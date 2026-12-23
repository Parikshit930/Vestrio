# Privacy & India Legal Compliance Readiness — Vestrio

> **Disclaimer:** Vestrio is NOT legally certified or automatically compliant with any statute. All draft policies and obligations below MUST be verified and signed off by qualified Indian legal counsel before public launch.

## Statutory Framework Considered
1. **Information Technology Act, 2000** & **IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021** (including 2026 amendments/corrigenda).
2. **Digital Personal Data Protection Act, 2023 (DPDP Act)** & **DPDP Rules, 2025** (respecting phased commencement provisions into May 2027).
3. **CERT-In Directions dated 28 April 2022**.
4. **Consumer Protection Act & E-Commerce Rules** (prior to enabling any future paid plans).

## Official Reference Links
- MeitY Consolidated IT Rules: https://www.meity.gov.in/static/uploads/2026/02/550681ab908f8afb135b0ad42816a1c9.pdf
- DPDP Rules Gazette: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
- DPDP Commencement Notification: https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf
- CERT-In Directions: https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf

## Technical Readiness Controls Built
- Data minimization & minimal Google OAuth scopes (`openid email profile`).
- 18+ eligibility confirmation (no full birth dates or government IDs collected).
- Unbundled consent ledger (`consent_records` + `policy_versions`, append-only).
- Self-service JSON data export (`GET /api/v1/privacy/export`).
- Tracked privacy & grievance requests with configurable SLA deadlines (`ack_due_at`, `resolution_due_at`).
- Account deletion scheduling with 30-day cancellation grace period (`account_deletion_requests`).
- User blocking, content reporting (24h fast-track queue for `unlawful_content`/`safety_concern`), moderation appeals, evidence preservation flags, and append-only `admin_audit_logs`.
- Security log retention target configurable via `SECURITY_LOG_RETENTION_DAYS=365` (supports 180-day CERT-In floor and 1-year DPDP Rule 6 readiness).
- Zero AI-generated media publishing in initial version.

## Items Requiring Manual Legal / Operational Action Before Launch
- [ ] Appoint and publish real Grievance Officer name, email, and address (`NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME`, etc.).
- [ ] Complete trademark & domain clearance and register formal legal entity.
- [ ] Have Indian legal counsel finalize Privacy Policy, Terms of Service, and Community Guidelines.
- [ ] Assess intermediary safe-harbour applicability with legal counsel.
- [ ] Confirm actual geographic storage of logs, backups, auth telemetry, and CDN records across Supabase, Google Cloud, and Cloudflare (if used).
- [ ] Verify NTP time synchronization traceable to NIC/NPL on production hosting/monitoring infrastructure.
- [ ] Designate security incident Point of Contact (PoC) capable of meeting applicable 6-hour CERT-In reporting windows.
