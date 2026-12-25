output "cloud_run_service_url" {
  description = "Internal Cloud Run service URL (place behind External App Load Balancer + Cloud Armor)"
  value       = google_cloud_run_v2_service.web.uri
}

output "private_assets_bucket" {
  description = "Private GCS bucket in asia-south1"
  value       = google_storage_bucket.private_assets.name
}

output "regional_log_bucket" {
  description = "India-region security log bucket ID"
  value       = google_logging_project_bucket_config.regional_security_logs.id
}

output "domain_events_topic" {
  description = "Pub/Sub domain events topic"
  value       = google_pubsub_topic.domain_events.id
}
