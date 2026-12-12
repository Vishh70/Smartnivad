# SmartNivad Database Verification Report

**Branch:** `feature/dealsmagnet-style-marketplace`
**Verified:** December 12, 2026

## 1. Test PostgreSQL Environment

- **Test Database:** Local Prisma Postgres (`npx prisma dev -n smartnivad` on `127.0.0.1:51214`, configured via gitignored `.env.local` for `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `CRON_SECRET`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD_HASH`).
- **Connection Pool Behavior (`src/lib/prisma.ts`):** Uses `max: 1` when targeting local Prisma Dev (`:51214`) to prevent concurrent PGlite socket errors, and `max: 10` for remote/production PostgreSQL (Neon / Vercel Postgres).

## 2. Migration & Seed Verification

- **Additive Migration Fix (`prisma/migrations/20261210000000_dealsmagnet_marketplace_expansion/migration.sql`):** Guarded creation of baseline tables/columns (`User`, `Account`, `Session`, `VerificationToken`, `WishlistFolder`, `Notification`, `AutomationLog`, `ViewHistory`, `ComparisonSEO`, `PlatformSetting`, `SocialPostQueue`, `SocialLog`, `Admin.password`, `WishlistItem.userId/folderId`) with idempotent `IF NOT EXISTS` / `DO $$ ... duplicate_object` blocks so `prisma migrate deploy` succeeds on fresh or `db push`-originated schemas without dropping production data.
- **Seed Counts (`npm run seed` / `db:seed:test`):** Verified PostgreSQL row counts: `Category: 24` (19 root + 5 subcategories), `Store: 9`, `Brand: 6`, `Deal: 6`, `Coupon: 1`, `SaleEvent: 2`, `PriceHistory: 6`, `Admin: 1`.

## 3. Verified Database Operations (`verify_full_stack.mjs`, `verify_automation.ts`, Playwright)

- **Catalog & Filters:** `/`, `/deals`, `/deal-finder`, `/coupons`, `/store/[slug]`, `/category/[slug]`, `/sales`, `/api/deals/search` query PostgreSQL directly (`verify_full_stack.mjs` 11/11 pass).
- **Affiliate Click Tracking:** `/go/[slug]` increments `Deal.clicks` (`126 -> 127`) and inserts `DealClick` rows before returning `302`.
- **Auth & Alerts:** `/api/auth/register` creates hashed `User` rows (`201`), `/api/alerts` creates `PriceAlert` rows (`201`), `/api/notifications/preferences` updates `NotificationPreference` (`200`), and `/api/contact` persists `ContactMessage` rows (`201`).
- **Automation & Price History:** `importMerchantFeed()` inserts new deals cleanly, skips duplicate `externalId`/`affiliateUrl` on re-import, updates prices/stock, appends `PriceHistory` rows, flags `>85%` discounts into `reviewQueue`, and `/api/cron/clean-expired` updates expired `LIVE` deals to `EXPIRED`.
- **Admin Dashboard & Audit:** Authenticated admin sessions load all `16/16` management modules and enforce role checks against non-admin users (`/access-denied`).

## 4. Vercel Preview / Production Database Status

- Live Vercel Preview routes return HTTP `200` with `0` runtime errors, showing `0` deals/stores because `npx prisma migrate deploy` and catalog seed/import have **not** yet been executed against the hosted remote Vercel database.
