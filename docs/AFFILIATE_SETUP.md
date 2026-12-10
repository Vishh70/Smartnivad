# Affiliate System Setup Guide — SmartNivad

## 1. Security & Redirect Architecture

All outbound deal and coupon links pass through `/go/[slug]` (`src/app/go/[slug]/route.ts`):

1. Verifies the `Deal` or `Coupon` exists and has `status = PUBLISHED`.
2. Validates the target URL via `validateSafeRedirectUrl` (`src/lib/affiliate/url-safety.ts`) — strictly permits `http:` / `https:` protocols and rejects `javascript:`, `data:`, `localhost`, loopback, and private RFC1918/metadata IP ranges.
3. Checks `AffiliateLink` for an active store-level tracking parameter override (`applyAffiliateTracking`), appending `trackingParam=trackingId` if not already set.
4. Hashes client IP (`sha256`), writes a `DealClick` analytics record, increments `clicks`, and responds with `302 Found`.

## 2. Admin Configuration

1. Sign in as Admin and open **Affiliate & Clicks** (`/secure-management-zone-.../affiliate-analytics`).
2. Add store tracking configurations (e.g., Store: `Amazon`, Param: `tag`, ID: `smartnivad-21`; Store: `Flipkart`, Param: `affid`, ID: `smartnivad`).
3. Toggle configurations Active/Paused without modifying database deals.
4. Review daily (24h), monthly (30d), store-wise, and product-wise click reports.

## 3. Compliance & Transparency

- Affiliate disclosure banner appears in the global footer, on every product detail CTA box, on `/about`, and on the dedicated `/affiliate-disclosure` page.
- Private API credentials (`AMAZON_CREATORS_CREDENTIAL_SECRET`, `FLIPKART_AFFILIATE_TOKEN`, etc.) are strictly server-only and never serialized to client components.
