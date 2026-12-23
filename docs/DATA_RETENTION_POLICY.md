# Data Retention Policy (Draft) — Vestrio

| Data Category | Retention Target | Deletion / Anonymization Strategy |
| --- | --- | --- |
| User profiles & private settings | Active account lifetime | Soft-delete on deletion request; 30-day grace period before permanent purge |
| Startups & private details | Until archived or owner deletes account | Cascading delete / soft-delete archive |
| Private messages & attachments | Conversation lifetime | Member/account purge cascade unless subject to legal hold |
| Security events (`security_events`) | `SECURITY_LOG_RETENTION_DAYS` (default **365 days**; minimum **180 days** for CERT-In alignment) | Automated TTL purge after `retain_until` unless under active investigation |
| Admin audit logs (`admin_audit_logs`) | Append-only (minimum 365 days or per legal hold) | Protected by immutability trigger |
| Consent records (`consent_records`) | Append-only for evidentiary auditability | Retained decoupled from deleted user profile (`ON DELETE SET NULL`) |
| Privacy & grievance requests | Statutory dispute/audit window | Anonymize after resolution window closes |

> **Note:** Confirm retention & backup purge timelines with Supabase (`ap-south-1`), Google Cloud (`asia-south1`), and legal counsel before launch.
