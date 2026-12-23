# ==============================================================================
# VESTRIO — Production Dockerfile for Google Cloud Run (Mumbai / asia-south1)
# Multi-stage minimal standalone image running as non-root user.
# ==============================================================================

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1. Dependencies
FROM base AS deps
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json* ./
RUN npm ci

# 2. Build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Public build-time vars (never pass secret keys via Docker ARG/ENV!)
ARG NEXT_PUBLIC_APP_NAME=Vestrio
ARG NEXT_PUBLIC_APP_URL=https://example.com
ARG NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY

ENV NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY

RUN npm run build

# 3. Runtime (non-root)
FROM base AS runner
ENV NODE_ENV=production \
    PORT=8080 \
    HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/v1/health || exit 1

CMD ["node", "server.js"]
