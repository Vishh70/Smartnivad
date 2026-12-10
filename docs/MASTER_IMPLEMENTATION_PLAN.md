# Master Implementation Plan — SmartNivad Marketplace Transformation

## 1. Goal & Scope

Transform SmartNivad (`feature/dealsmagnet-style-marketplace`) into a complete, production-ready DealsMagnet-style affiliate shopping deals platform using independent code, preserving existing working backend/auth/database data via safe additive Prisma migrations.

## 2. Architecture & Tech Stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript 5
- **Styling:** Tailwind CSS v4 (clean `#F6F8FB` light-gray / `#FFFFFF` card / `#0F2942` navy & `#FFCC24` amber CTA design system)
- **Database:** PostgreSQL + Prisma 7.8 (`@prisma/adapter-pg`)
- **Auth:** NextAuth v4 (`CredentialsProvider` + `GoogleProvider`)
- **Media / AI / QA:** Cloudinary, Google Gemini API, Vitest, Playwright

## 3. Sequential Implementation Phases

### Phase A — Database Schema & Core Backend Services (Additive Migration)

1. **Extend `prisma/schema.prisma` (additive only):**
   - `Category`: add `parentId String?` self-relation (`parent`, `subcategories`) for subcategories.
   - `Deal`: add `specifications Json?`, `reviewCount Int @default(0)`, `isPrime Boolean @default(false)`.
   - `Coupon`: add `isVerified Boolean @default(true)`, `instructions String? @db.Text`.
   - `User`: add `password String?` (for email/password public registration), `priceAlerts PriceAlert[]`, `notificationPref NotificationPreference?`.
   - `SaleEvent`: `id`, `slug`, `title`, `description`, `bannerUrl`, `storeId?`, `startDate`, `endDate`, `status`, `isFeatured`, `seoTitle`, `seoDesc`, `deals` relation (`SaleEventDeal` join or `saleEventId` on `Deal` / join table).
   - `PriceAlert`: `id`, `userId`, `dealId`, `targetPrice`, `isActive`, `triggeredAt`, `createdAt`, `updatedAt`.
   - `AffiliateLink`: `id`, `storeId`, `name`, `baseUrl`, `trackingParam`, `trackingId`, `isActive`, `notes`, `createdAt`, `updatedAt`.
   - `ContactMessage`: `id`, `name`, `email`, `subject`, `message`, `status`, `createdAt`.
   - `AdminAuditLog`: `id`, `adminEmail`, `action`, `entityType`, `entityId`, `details Json?`, `createdAt`.
   - `NotificationPreference`: `id`, `userId`, `emailEnabled`, `webPushEnabled`, `whatsappPhone`, `whatsappOptIn`, `telegramOptIn`, `minDiscount`, `pushSubscription Json?`, `updatedAt`.
2. **Generate additive SQL migration** (`prisma/migrations/<ts>_dealsmagnet_marketplace_expansion/migration.sql`) and run `npx prisma validate` + `npx prisma generate`.
3. **Update `prisma/seed.ts`:** Add realistic Indian stores (Amazon, Flipkart, Myntra, AJIO, Meesho, Tata CLiQ, Croma, Reliance Digital, Nykaa), full category & subcategory hierarchy (Mobiles, Laptops, Electronics, Computers, Gaming, Headphones, Fashion, Home & Kitchen, Grocery, Beauty, Personal Care, Sports, Furniture, Automotive, Books, Travel, Appliances), sale events, coupons, and affiliate configs.

### Phase B — Backend APIs, Affiliate Security, Price Alerts & Automation

1. **`/api/alerts` (`GET`, `POST`, `DELETE`)**: Authenticated `PriceAlert` CRUD with Zod validation & rate limiting.
2. **`/api/contact` (`POST`)**: Validated contact form persistence into `ContactMessage`.
3. **`/api/auth/register` (`POST`)**: Public user registration with bcrypt password hashing, duplicate check, and Zod validation.
4. **`/api/notifications` (`GET`, `PATCH`) & `/api/notifications/preferences` (`GET`, `PUT`)**: User notification inbox, mark-read, web push & WhatsApp/email opt-in/unsubscribe controls.
5. **`/api/deals/search` (`GET`)**: Reusable database-backed search/filter endpoint supporting keyword, category, subcategory, store, brand, min/max price, min/max discount, rating, reviewCount, isPrime, availability, sort, pagination.
6. **Harden `/go/[slug]`**: Enforce `https:` URL validation (prevent open/unsafe redirects), handle expired/missing deals cleanly, record `DealClick`.
7. **Automation & Social Enhancements**:
   - `src/lib/affiliate/feed-importer.ts`: Approved CSV/JSON merchant feed parser & normalizer feeding `runProductDiscovery`.
   - `src/lib/affiliate/price-monitor.ts`: Trigger `PriceAlert` -> `Notification` when price drops at or below `targetPrice`.
   - `src/lib/social/providers/whatsapp.ts` & `email.ts` & `webpush.ts`: Config-driven adapters with minimum discount threshold, duplicate check against `SocialLog`/`SocialPostQueue`, and admin approval support.

### Phase C — UI/UX Redesign & Complete Public Storefront

1. **Shared Design System & Navigation:**
   - Update `src/app/globals.css` (clean light theme, remove glassmorphism/aurora bloat on public pages).
   - Redesign `src/components/layout/Navbar.tsx`: compact 64px solid bar, inline search input with live suggestions & form submit to `/deal-finder?q=...`, clean links (`Live Deals`, `Hot Deals`, `Deal Finder`, `Coupons`, `Stores`, `Categories`, `Sales`, `Quiz`, `Blog`), Wishlist badge, Auth menu, mobile drawer.
   - Redesign `src/components/layout/BottomNav.tsx`: crisp light/navy mobile dock (`Home`, `Deals`, `Finder`, `Coupons`, `Wishlist`).
   - Redesign `src/app/(public)/layout.tsx` Footer: DealsMagnet-inspired 4-column compact footer with social links, top stores, top categories, legal links including `/affiliate-disclosure` and `/sitemap-directory`, and affiliate disclosure.
2. **Reusable Compact Deal Card (`src/components/sections/DealCard.tsx` & `ProductCard.tsx`):**
   - Clean white card, product image, discount `%` badge, Hot/Flash/Expired tag, store badge, relative posting time, stock status, expiry indicator, 2-line title, price (`₹`), strikethrough MRP, Wishlist toggle, Share button (native share / copy / WhatsApp), and `View Deal` CTA.
3. **Homepage (`src/app/(public)/page.tsx`, `MarketplaceHome.tsx`, `DealsMagnetFeed.tsx`):**
   - Telegram/WhatsApp opt-in banner strip.
   - Tabbed Deal Feed (`Latest Deals`, `Hot Deals`, `Live Deals`, `Trending Deals`, `Flash Deals`, `Coupons`) with `Load More` & category quick filter.
   - Embedded Quick **Deal Finder** widget.
   - **Popular Categories**, **Popular Stores**, **Top Coupons**, **Upcoming & Active Sale Events**.
4. **Public Pages:**
   - `/deals` (database-backed filtering, tabs, server pagination)
   - `/deal-finder` (full DB filters: keyword, category, subcategory, store, brand, min/max price, min/max discount, rating, review count, Prime, availability, sort including popularity, pagination, reset)
   - `/product/[slug]` (gallery, offer/MRP/savings/discount, specs table, AI summary, pros/cons, coupons, bank offers, price history chart, price drop alert, working WhatsApp/Telegram/X/copy share buttons, breadcrumbs, related & similar deals, expired banner)
   - `/category` & `/category/[slug]` (parent + subcategory chips, real DB filtering/sorting/pagination)
   - `/store` & `/store/[slug]` (store hero, store coupons with real copy, category filter, paginated deals)
   - `/brand` & `/brand/[slug]` (clean light directory & filtered deals)
   - `/coupons` (search, store/category filters, verified badge, instructions, copy code, `/go/[slug]`)
   - `/sales` & `/sales/[slug]` (active & upcoming sale events with countdown & deals)
   - `/quiz-answers`, `/quiz-answers/[slug]`, `/blog`, `/blog/[slug]`, `/guides`, `/guides/[slug]`, `/compare`, `/compare/[slug]`
   - `/login`, `/register`, `/wishlist`, `/dashboard`, `/profile`
   - `/about`, `/contact` (working persisted form), `/privacy`, `/terms`, `/affiliate-disclosure`, `/disclaimer`, `/sitemap-directory`, `/not-found`.

### Phase D — Complete Admin Dashboard

1. Expand Admin Overview (`/secure-management-zone-...`) with all required KPIs: total products, active deals, expired deals, coupons, stores, categories, users, affiliate clicks, popular products, recent automation & import stats.
2. Add/complete Admin management modules with server-side `requireAdmin()` & `AdminAuditLog` recording:
   - Coupons CRUD (`/coupons`)
   - Sale Events CRUD (`/sales`)
   - Users & Roles (`/users`)
   - Affiliate Links & Click Analytics (`/affiliate-analytics`)
   - Social Automation Queue & Logs (`/social`)
   - Bulk Import (CSV/JSON/URLs) & Automation Schedules (`/automation`)
   - SEO & Homepage Sections (`/settings`)
   - Audit Logs (`/audit-logs`)
   - Update `AdminSidebar.tsx` to link every module cleanly.

### Phase E — SEO, Security, Documentation & QA

1. **SEO:** Dynamic metadata, canonical URLs, Open Graph, Product + Offer + BreadcrumbList + WebSite JSON-LD, updated `sitemap.ts` (including `/sales/*`, `/guides`, `/affiliate-disclosure`), `robots.ts` blocking admin & private user routes.
2. **Verification & Tests:**
   - Fix all ESLint, TypeScript, and unit test issues; add Vitest tests for new helpers/APIs.
   - Run `npm run lint`, `npm run type-check`, `npm run test`, `npm run build`.
   - Run Playwright browser verification across `360px`, `390px`, `768px`, `1024px`, `1440px`, `1920px` and visually compare screenshots against DealsMagnet.
3. **Documentation:** Complete all 12 required docs in `docs/` and update `IMPLEMENTATION_PROGRESS.md`.
