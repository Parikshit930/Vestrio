# ==============================================================================
# VESTRIO — External Application Load Balancer (Reference Blueprint Only)
# STATUS: DO NOT APPLY WITHOUT BUDGET APPROVAL.
# Routes HTTPS traffic globally to Cloud Run in Mumbai (asia-south1) via a
# Serverless Network Endpoint Group (NEG).
# ==============================================================================

resource "google_compute_global_address" "web_lb_ip" {
  name = "${local.name_prefix}-lb-ip"
}

resource "google_compute_region_network_endpoint_group" "web_neg" {
  name                  = "${local.name_prefix}-web-neg"
  network_endpoint_type = "SERVERLESS"
  region                = var.region

  cloud_run {
    service = google_cloud_run_v2_service.web.name
  }
}

resource "google_compute_backend_service" "web_backend" {
  name                  = "${local.name_prefix}-web-backend"
  protocol              = "HTTPS"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  timeout_sec           = 30

  backend {
    group = google_compute_region_network_endpoint_group.web_neg.id
  }

  # Optional Cloud CDN only for public immutable assets; never enable for /api or auth.
  enable_cdn = false

  log_config {
    enable      = true
    sample_rate = 0.25
  }
}

resource "google_compute_url_map" "web_https" {
  name            = "${local.name_prefix}-url-map"
  default_service = google_compute_backend_service.web_backend.id
}

# Redirect HTTP (80) -> HTTPS (443)
resource "google_compute_url_map" "http_redirect" {
  name = "${local.name_prefix}-http-redirect"

  default_url_redirect {
    https_redirect         = true
    redirect_response_code = "MOVED_PERMANENTLY_DEFAULT"
    strip_query            = false
  }
}

resource "google_compute_target_http_proxy" "http_proxy" {
  name    = "${local.name_prefix}-http-proxy"
  url_map = google_compute_url_map.http_redirect.id
}

resource "google_compute_global_forwarding_rule" "http_rule" {
  name                  = "${local.name_prefix}-http-rule"
  ip_address            = google_compute_global_address.web_lb_ip.address
  port_range            = "80"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  target                = google_compute_target_http_proxy.http_proxy.id
}

# Note: Attach a Google-managed SSL certificate for your verified custom domain
# before creating the HTTPS target proxy and port-443 forwarding rule.
# Liveness probe:   /api/v1/health       (GET / HEAD -> 200)
# Readiness probe:  /api/v1/health/ready (GET / HEAD -> 200 ready | 503 degraded)
