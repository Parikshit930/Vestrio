variable "project_id" {
  description = "Target Google Cloud project ID (dedicated per environment)"
  type        = string
}

variable "region" {
  description = "Primary India deployment region"
  type        = string
  default     = "asia-south1"
}

variable "environment" {
  description = "Environment name (staging or prod)"
  type        = string
  validation {
    condition     = contains(["staging", "prod"], var.environment)
    error_message = "environment must be staging or prod."
  }
}

variable "container_image" {
  description = "Immutable Artifact Registry image digest for Vestrio web"
  type        = string
}

variable "min_instances" {
  description = "Minimum Cloud Run instances (0 avoids idle cost in staging)"
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Hard cap to protect PostgreSQL connection budget (see docs/DATABASE_INDEXES.md)"
  type        = number
  default     = 10
}

variable "container_concurrency" {
  description = "Tuned via k6 load testing; do not blindly set to 1000"
  type        = number
  default     = 40
}

variable "security_log_retention_days" {
  description = "Regional log retention (>=180 for CERT-In, 365 for DPDP readiness)"
  type        = number
  default     = 365
}
