# Incident Response Plan — Vestrio

## Severity Levels
- **SEV-1 (Critical):** Active data breach, unauthorized access to private messages/startups, exposed service-role key, or account takeover affecting multiple users.
- **SEV-2 (High):** Privilege escalation bug, RLS bypass, widespread outage, or unlawful content incident requiring urgent escalation.
- **SEV-3 (Medium):** Rate-limit failure, isolated bug, or suspicious login spike contained by automated controls.

## Response Workflow
1. **Detect & Triage:** Review structured logs, `security_events`, and Cloud Run / Supabase alerts. Record exact UTC and IST timestamps.
2. **Contain:** Rotate compromised keys/tokens in Supabase & Secret Manager immediately; suspend compromised accounts via Admin Console; preserve forensic logs (do NOT delete evidence).
3. **Notify (India CERT-In & DPDP Readiness):**
   - Assess whether the incident falls within mandatory **CERT-In 6-hour reporting** categories and notify the designated security PoC + legal counsel immediately.
   - Prepare DPDP breach notification drafts for affected Data Principals and the Data Protection Board as applicable when those rules take effect.
4. **Eradicate & Recover:** Patch root cause, add regression security tests, verify RLS policies, deploy via CI.
5. **Post-Incident Review:** Document root cause, timeline, and preventive controls. Never store raw secrets or private message contents in post-mortem docs.
