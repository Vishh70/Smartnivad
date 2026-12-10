# SmartNivad marketplace parity roadmap
## Reference audit (2026-12-10)
Public reference: https://www.dealsmagnet.com/, /sitemap, /amazon-deal-finder/, /Credits, /ToS, /offers/amazon/amazon-deal-finder, and public deal detail pages. Credits list CodeIgniter, Bootstrap, jQuery, Select2, SweetAlert, Font Awesome, BxSlider and Cloudflare. No verified open-source repository for the original application was found. Implement functionality independently; do not copy proprietary code, content, logo or database.
## Product and architecture
SmartNivad remains a Next.js 15 / TypeScript / Tailwind / Prisma / PostgreSQL app, with existing NextAuth, affiliate redirects, PWA and admin tooling. Maintain original branding. Preserve current route compatibility and avoid destructive database migrations. The marketplace is a discovery platform, not a checkout/payment service.
## Route and feature matrix
| User surface | Target route | Scope |
| --- | --- | --- |
| Homepage | / | Compact header, live feed, hot deals, promotions, coupons, store/category discovery, finder entry and footer |
| Marketplace | /marketplace | Searchable card feed; published data only |
| All / hot / live deals | /deals | Server-side pagination, category/store/brand, sorting, expiry and stock indicators |
| Deal detail | /product/[slug] | Image, offer price, original price, discount, retailer, updated timestamp, extra coupons and bank offers, terms, affiliate CTA, related deals |
| Advanced finder | /deal-finder | Keyword, category, brand, store, price min/max, discount min/max, minimum rating, sorting, pagination; Prime and review count only if provider supplies them |
| Categories | /category | Broad categories, subcategories, SEO pages |
| Stores | /store | Retailer directory and store-specific offers |
| Brands | /brand | Brand directory and filtered deals |
| Coupons | /coupons | Codes, copy action, terms, store, expiry, redemption link |
| Quiz and blog | /quiz-answers, /blog | Published editorial posts with no invented answers |
| Sale events | proposed /sales/[slug] | Event dates, banners, store and category filters |
| Saved deals / alerts | /wishlist, /dashboard | Existing account functions, opt-in notifications |
| Affiliate redirect | existing /go | Validated retailer link, click event, disclose commissions |
## Delivery sequence and gates
1. Audit public reference and existing source. Preserve main; work through PR 33.
2. Implement marketplace and discovery: compact homepage, navigation, feed tabs, deal finder, real query-backed filters, pagination, accessible mobile cards. Test real records, empty results, invalid filters and links.
3. Extend details, coupon and store pages: additional bank/coupon offers, exact terms and dates, reusable compact cards, breadcrumbs, canonical SEO. Add missing hierarchical category and sale-event models via reviewed additive migrations only.
4. Deal ingestion: authorized affiliate APIs/product feeds, merchant partnerships or manual admin entry; normalize retailer IDs, currency and URLs; deduplicate, validate price/MRP, image rights, availability and expiry; store provenance and timestamps; recheck by permitted provider limits; queue failures, prevent duplicate social messages, do not fabricate offers. Amazon and other merchant integrations require separately authorized credentials.
5. Admin workflow: inspect existing roles, import queue, automation logs, audit trails, review and publish/expire controls, coupon and sale events, click reports. Keep credentials server-side; protect admin routes with server authorization, not hidden paths.
6. Notifications: opt-in Telegram channel and authorized WhatsApp Business messaging, rate limits, unsubscribe, retry and idempotency. No scraped phone numbers or unsolicited messages.
7. QA and deployment: npm run lint, npm run type-check, npm run test, npm run build, npm run test:e2e, responsive at 390/768/1440, accessibility, SEO and affiliate redirect tests. Preview with production-like test DB; confirm real provider data, no fabricated claims, then merge after review. No production deployment or migration before validation.
## Acceptance criteria
- Every visible filter produces correct results across all published records, not just the initial client subset.
- Newest feed orders by publication/creation time; hot/live tabs match data; stale, out-of-stock and expired offers handled explicitly.
- Mobile and desktop navigation reach all public features; no dead links.
- Prices and coupons use verified data and timestamps; price changes do not silently imply an offer is still valid.
- Admin actions require authorization; links validated; secret values never committed; tracking/privacy consent reviewed.
- Tests and preview build must pass before main changes.
## Current status
PR 33 includes a marketplace feed. Subsequent commits implement a server-query finder and connect the homepage/navigation. Remaining stages are tracked above; source parity, complete UI parity, integration access, live data, browser checks and deployment are not claimed complete.
