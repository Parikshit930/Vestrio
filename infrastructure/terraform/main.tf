# ==============================================================================
# VESTRIO — Google Cloud Mumbai (asia-south1) Terraform Blueprint
# STATUS: REFERENCE BLUEPRINT ONLY — DO NOT APPLY WITHOUT BUDGET APPROVAL.
# Estimated cost when applied: ~$65-$135/mo (staging) | ~$200-$530+/mo (prod).
# See docs/COST_ESTIMATES.md before enabling billing.
# ==============================================================================

terraform {
  required_version = ">= 1.8.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

locals {
  name_prefix = "vestrio-${var.environment}"
  labels = {
    app         = "vestrio"
    environment = var.environment
    managed_by  = "terraform"
  }
}

# Regional India Cloud Logging bucket (CERT-In / DPDP readiness — 180 to 365 days)
resource "google_logging_project_bucket_config" "regional_security_logs" {
  project        = var.project_id
  location       = var.region
  bucket_id      = "${local.name_prefix}-security-logs"
  retention_days = var.security_log_retention_days
}

# Private Cloud Storage bucket for user uploads & attachments (no public access)
resource "google_storage_bucket" "private_assets" {
  name                        = "${local.name_prefix}-private-assets-${var.project_id}"
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels                      = local.labels

  versioning {
    enabled = true
  }

  lifecycle_rule {
    action { type = "Delete" }
    condition {
      num_newer_versions = 5
      with_state         = "ARCHIVED"
    }
  }
}

# Pub/Sub topic + dead-letter queue for transactional outbox events
resource "google_pubsub_topic" "domain_events_dlq" {
  name   = "${local.name_prefix}-domain-events-dlq"
  labels = local.labels
}

resource "google_pubsub_topic" "domain_events" {
  name   = "${local.name_prefix}-domain-events"
  labels = local.labels
}

resource "google_pubsub_subscription" "domain_events_worker" {
  name                 = "${local.name_prefix}-domain-events-worker"
  topic                = google_pubsub_topic.domain_events.id
  ack_deadline_seconds = 30

  dead_letter_policy {
    dead_letter_topic     = google_pubsub_topic.domain_events_dlq.id
    max_delivery_attempts = 5
  }

  retry_policy {
    minimum_backoff = "10s"
    maximum_backoff = "600s"
  }
}

# Cloud Run service account (least privilege — no Owner/Editor!)
resource "google_service_account" "web_runtime" {
  account_id   = "${local.name_prefix}-web-sa"
  display_name = "Vestrio Web Runtime (${var.environment})"
}

# Cloud Run (Mumbai asia-south1) with capped max_instances to protect DB pool
resource "google_cloud_run_v2_service" "web" {
  name     = "${local.name_prefix}-web"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"
  labels   = local.labels

  template {
    service_account = google_service_account.web_runtime.email

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    max_instance_request_concurrency = var.container_concurrency

    containers {
      image = var.container_image
      ports { container_port = 8080 }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }

      startup_probe {
        http_get {
          path = "/api/v1/health"
          port = 8080
        }
      }
    }
  }
}

# Secret Manager placeholders (values added out-of-band, never in Terraform state/Git)
resource "google_secret_manager_secret" "db_url" {
  secret_id = "${local.name_prefix}-database-url"
  labels    = local.labels
  replication {
    user_managed {
      replicas { location = var.region }
    }
  }
}

resource "google_secret_manager_secret" "service_role_key" {
  secret_id = "${local.name_prefix}-supabase-service-role"
  labels    = local.labels
  replication {
    user_managed {
      replicas { location = var.region }
    }
  }
}
