# Terraform Blueprint (Not Applied)

This directory holds the **reference blueprint** for migrating Vestrio to paid Google Cloud infrastructure in **Mumbai (`asia-south1`)**.

- **Do not run `terraform apply`** without reviewing [docs/COST_ESTIMATES.md](../../docs/COST_ESTIMATES.md) and approving billing.
- Cloud SQL PostgreSQL, Memorystore for Redis, VPC Serverless Access, External Application Load Balancer, and Cloud Armor are intentionally omitted from active `main.tf` apply defaults so no accidental fixed monthly charges are created if someone runs a preview.
- Always validate changes safely without billing using:
  ```bash
  terraform init -backend=false
  terraform validate
  ```
