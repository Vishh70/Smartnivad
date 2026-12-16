-- =============================================================================
-- SmartNivad: Supabase PostgreSQL Row-Level Security (RLS) Hardening
-- =============================================================================
-- STAGING-FIRST WORKFLOW (Do NOT run blindly on Production):
--   1. Run this script first on your Staging / Preview Supabase database.
--   2. Verify Prisma queries (via `DATABASE_URL` / `postgres` owner role), NextAuth
--      logins, notifications, price-monitor cron, and public catalog reads work.
--   3. Verify `anon` / `authenticated` REST calls cannot read private tables.
--   4. Only then apply to Production during a verified release window.
--
-- Ensures all tables in the exposed `public` schema have RLS enabled so the
-- Supabase Data API (`anon` / `authenticated` keys) CANNOT access private user,
-- auth, notification, alert, queue, or admin tables.
--
-- Prisma connects as the server-side `postgres` role (which owns the tables)
-- while NextAuth enforces application-level user & admin authorization.
-- =============================================================================

-- 1. Enable RLS on every table in `public`
ALTER TABLE public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VerificationToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Admin" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NotificationPreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PriceAlert" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WishlistItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."WishlistFolder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ViewHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DealClick" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AutomationLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AdminAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PlatformSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ContactMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NewsletterSubscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SocialPostQueue" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SocialLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DiscoveryRun" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ImportQueueItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AffiliateLink" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."Deal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Store" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Brand" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Coupon" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PriceHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."BankOffer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SaleEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."QuizPost" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."BlogPost" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Content" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ContentProduct" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ComparisonSEO" ENABLE ROW LEVEL SECURITY;

-- 2. Revoke direct Data API write privileges from anon & authenticated roles
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- 3. Revoke direct Data API SELECT on all private/internal tables
REVOKE SELECT ON
  public."User",
  public."Account",
  public."Session",
  public."VerificationToken",
  public."Admin",
  public."Notification",
  public."NotificationPreference",
  public."PriceAlert",
  public."WishlistItem",
  public."WishlistFolder",
  public."ViewHistory",
  public."DealClick",
  public."AutomationLog",
  public."AdminAuditLog",
  public."PlatformSetting",
  public."ContactMessage",
  public."NewsletterSubscriber",
  public."SocialPostQueue",
  public."SocialLog",
  public."DiscoveryRun",
  public."ImportQueueItem",
  public."AffiliateLink"
FROM anon, authenticated;

-- 4. Public read-only RLS policies for public storefront catalog tables only
DROP POLICY IF EXISTS "public_read_published_deals" ON public."Deal";
CREATE POLICY "public_read_published_deals"
  ON public."Deal"
  FOR SELECT
  TO anon, authenticated
  USING (status = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_categories" ON public."Category";
CREATE POLICY "public_read_categories"
  ON public."Category"
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_stores" ON public."Store";
CREATE POLICY "public_read_stores"
  ON public."Store"
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_brands" ON public."Brand";
CREATE POLICY "public_read_brands"
  ON public."Brand"
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_published_coupons" ON public."Coupon";
CREATE POLICY "public_read_published_coupons"
  ON public."Coupon"
  FOR SELECT
  TO anon, authenticated
  USING (status = 'PUBLISHED');

DROP POLICY IF EXISTS "public_read_price_history" ON public."PriceHistory";
CREATE POLICY "public_read_price_history"
  ON public."PriceHistory"
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."Deal" d
      WHERE d.id = "PriceHistory"."dealId"
        AND d.status = 'PUBLISHED'
    )
  );

-- =============================================================================
-- Rollback Reference (only run manually if RLS policies block an integration)
-- =============================================================================
-- DROP POLICY IF EXISTS "public_read_published_deals" ON public."Deal";
-- DROP POLICY IF EXISTS "public_read_categories" ON public."Category";
-- DROP POLICY IF EXISTS "public_read_stores" ON public."Store";
-- DROP POLICY IF EXISTS "public_read_brands" ON public."Brand";
-- DROP POLICY IF EXISTS "public_read_published_coupons" ON public."Coupon";
-- DROP POLICY IF EXISTS "public_read_price_history" ON public."PriceHistory";
--
-- To revert table RLS flags on a specific table if needed:
-- ALTER TABLE public."Deal" DISABLE ROW LEVEL SECURITY;
-- (Repeat only for affected tables; never leave private auth/token tables open.)
