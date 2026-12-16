# SmartNivad Database Verification Report

**Branch:** `feature/dealsmagnet-style-marketplace`
**Verified:** December 12, 2026

## 1. Local Test PostgreSQL vs Hosted Vercel Environment

- **Local Test PostgreSQL (`localhost:51214`):** Persistent Prisma Postgres (`npx prisma dev -n smartnivad`), configured via gitignored `.env.local` (`DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`). Note: this machine has no Docker or standalone system `postgresql` server installed (`Get-Command docker,psql,pg_ctl` returned missing), so `max: 1` is preserved in `src/lib/prisma.ts` for `:51214` (where PGlite errors with `bind message supplies 25 parameters` under `max > 1`), while standard hosted Postgres uses `max: 10`.
- **Hosted Vercel Preview (`https://smartnivad-l099qy9is-vishnuaware70-2124s-projects.vercel.app`):**
  - `GET /api/health` returned **`HTTP 503 {"status":"error","database":"disconnected","timestamp":"2026-12-12T13:22:54.850Z"}`**.
  - Local `vercel` CLI reports `Logged out` and `.vercel/project.json` is absent, with no Vercel/Postgres tokens available in machine env. Therefore, Preview vs Production database isolation check, remote `npx prisma migrate deploy`, and remote preview catalog seeding are **BLOCKED** pending user Vercel dashboard connection / authentication.

## 2. Local Migration, Query & CRUD Verification

- **Additive Migration Fix (`prisma/migrations/20261210000000_dealsmagnet_marketplace_expansion/migration.sql`):** Idempotent baseline guards ensure `prisma migrate deploy` applies cleanly to both fresh and `db push`-originated databases without dropping production data.
- **Seed Counts (`npm run seed` / `db:seed:test`):** `Category: 24` (`19` root + `5` subcategories), `Store: 9`, `Brand: 6`, `Deal: 6`, `Coupon: 1`, `SaleEvent: 2`, `PriceHistory: 6`, `Admin: 1`.
- **Query Concurrency Hardening (`src/lib/data.ts`):** Replaced `prisma.$transaction` with `Promise.all` in `queryDeals()`, eliminating `P2028` transaction contention timeouts during concurrent 4-worker E2E runs (`60/61` passed).
- **Verified Operations:** Catalog search/filters (`verify_full_stack.mjs` `11/11`), `/go/[slug]` click increment & `DealClick` insert, `/api/auth/register` (`201`), `/api/alerts` (`201`), `/api/notifications/preferences` (`200`), `/api/contact` (`201`), `16/16` Admin CRUD/management modules, and `verify_automation.ts` CSV deduplication + `PriceHistory` + expiry transitions.
