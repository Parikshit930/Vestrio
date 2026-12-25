# Cloud Armor WAF & DDoS Policy Blueprint (Paid GCP Only)

Reference rules to attach to the External Application Load Balancer backend service when migrating from Cloudflare Workers Free to Google Cloud:

1. **Default Allow + Preconfigured OWASP ModSecurity CRS Rules** (`evaluatePreconfiguredWaf`):
   - `sqli-v33-stable` (sensitivity 1–2)
   - `xss-v33-stable` (sensitivity 1–2)
   - `rfi-v33-stable`, `lfi-v33-stable`, `rce-v33-stable`, `scannerdetection-v33-stable`
2. **Adaptive Protection:** Enable Layer-7 DDoS defense on production backend policies.
3. **Edge Rate Limiting (IP + path):**
   - `/api/v1/auth/*` and `/auth/*`: 30 req/min/IP (throttle action `429`)
   - `/api/v1/uploads`: 15 req/min/IP
   - `/api/v1/reports`: 10 req/5min/IP
   - `/api/v1/*`: 120 req/min/IP baseline
4. **Origin Hardening:** Set Cloud Run `ingress = INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER` so callers cannot bypass Cloud Armor.
5. **Regional Logging:** Route HTTP Load Balancer + Cloud Armor logs to the `asia-south1` security log bucket (`security_log_retention_days = 365`).
