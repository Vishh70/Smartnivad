# Complete Feature List (DealsMagnet Reference + SmartNivad Scope)

This document catalogs every verified public feature observed on DealsMagnet alongside SmartNivad's enhanced capabilities.

## 1. Public Discovery & Navigation

- Compact sticky header (`~64px`) with brand mark, primary links (`Live Deals`, `Hot Deals`, `Deal Finder`, `Coupons`, `Stores`, `Categories`, `Quiz`, `Blog`), global search bar/modal, wishlist badge, and account menu.
- Mobile hamburger slide-out drawer with browse, category, and community links.
- Fixed mobile bottom navigation bar (`Home/Just In`, `Deals`, `Deal Finder`, `Coupons`, `Wishlist`).
- HTML Sitemap / Site Navigation directory (`/sitemap-directory` or `/sitemap` + XML `/sitemap.xml`).

## 2. Homepage Modules

- Community alert strip (Telegram channel & WhatsApp updates opt-in).
- Tabbed primary feed: **Latest/Live Deals**, **Hot Deals**, **Featured/Trending Deals**, **Coupons**, with `Load More` / pagination.
- Ongoing Sale Events / Flash Deals strip with countdowns.
- Embedded quick **Deal Finder** search & filter box linking to `/deal-finder`.
- **Popular Categories** horizontal/grid chips.
- **Popular Stores** carousel/grid with `View All ->`.
- **Top Coupons** cards with instant copy & affiliate redirect.
- **Trending Deals** section & brand/store quick links.
- Collapsible SEO intro / platform FAQ & 4-column footer with affiliate disclosure.

## 3. Deal Cards & Product Detail Experience

- **Compact Deal Card:** Product image, discount `%` badge, Hot/Flash/Expired indicator, relative posting time (`26 min ago`, `1 hr ago`), store badge, 2-line title, current price (`₹`), strikethrough MRP (`₹`), stock/staleness indicator, wishlist toggle, share action, and primary `View Deal` / `Buy` CTA.
- **Product Detail Page (`/product/[slug]`):**
  - Breadcrumbs (`Home > Category > Subcategory > Brand > Product`).
  - Product gallery/image, deal type badge (`#Hotdeal`, `#FlashDeal`, `#Expired`), last verified timestamp.
  - Offer Price, MRP, Total Savings (`₹`), Discount `%`.
  - Merchant badge + primary `Get Deal` button (`/go/[slug]` affiliate redirect) + explicit expired/out-of-stock state.
  - Share options (WhatsApp, Telegram, X/Twitter, copy link) & Wishlist toggle.
  - Available store coupons & Bank/Card Instant Discount + EMI offers calculator.
  - Interactive Price History graph (30d / 90d / 1y) & Price Drop Alert subscription.
  - Product description, AI highlights/summary, Pros & Cons, specifications table.
  - Related deals from the same category/brand.

## 4. Advanced Deal Finder (`/deal-finder`)

- Full PostgreSQL database-backed filtering & sorting across all published deals:
  - Keyword search (title, description, brand, category, store, tags)
  - Category & Subcategory (cascading/hierarchical)
  - Store & Brand filters
  - Min Price & Max Price
  - Min Discount % & Max Discount % (dual slider / inputs)
  - Minimum Customer Rating (`1+` to `5` stars) & Review count filter when available
  - Prime eligibility & In-Stock / Availability filter
  - Sort options: `Latest`, `Highest Discount`, `Lowest Price`, `Highest Price`, `Top Rated`, `Most Popular`
  - Server pagination, URL query state synchronization (shareable filter URLs), Reset Filters button.

## 5. Categories, Stores, Brands, Coupons & Sale Events

- **Categories (`/category`, `/category/[slug]`):** Hierarchical parent categories + subcategories with category-level filtering, pagination, and SEO metadata.
- **Stores (`/store`, `/store/[slug]`):** Merchant directory + per-store hub with store overview, active coupons, category breakdown, and paginated deals.
- **Brands (`/brand`, `/brand/[slug]`):** Brand directory + brand-filtered deal listings.
- **Coupons (`/coupons`):** Store-wise & category-wise tabs, keyword search, copy-to-clipboard code reveal, verified badge, expiry countdown, terms & conditions, and `/go/[slug]` redemption redirect.
- **Sale Events (`/sales`, `/sales/[slug]`):** Active & upcoming retail sale events (e.g., Great Indian Festival, Big Billion Days) with event dates, store tags, featured deals, and countdowns.

## 6. Editorial, Comparison & User Accounts

- **Quiz Answers (`/quiz-answers`, `/quiz-answers/[slug]`):** Daily Amazon/Flipkart quiz answers, platform filter, prize info, archive pagination, FAQ.
- **Blog & Buying Guides (`/blog`, `/blog/[slug]`, `/guides`, `/guides/[slug]`, `/best/[slug]`, `/reviews/[slug]`):** Guides, listicles, and deal roundups.
- **Product Comparison (`/compare`, `/compare/[slug]`):** Side-by-side comparison of deals, specs, and pricing.
- **User Accounts (`/login`, `/register`, `/wishlist`, `/dashboard`, `/profile`, `/alerts`):** Authentication (Credentials + Google OAuth), Wishlist folders, Price Alerts management, Recently Viewed history, Notification preferences.
- **Trust & Legal Pages:** `/about`, `/contact` (working persisted inquiry form), `/privacy`, `/terms`, `/affiliate-disclosure`, `/disclaimer`, custom `/not-found`.

## 7. Backend, Automation, Affiliate, Social & Admin

- **Ingestion & Price Monitoring:** Adapter-based provider registry (Amazon Creators API, Flipkart Affiliate API, CSV/JSON feed importer, One-Link importer), normalization, deduplication, discount calculation, stock/expiry detection, retry/circuit breaker, rate limiting, `ImportQueueItem` & `DiscoveryRun` logs.
- **Affiliate System:** Retailer-wise tracking tags, validated `/go/[slug]` redirect with click logging (`DealClick`), store-wise & product-wise analytics, daily/monthly reports.
- **Social & Notification Automation:** Telegram bot, WhatsApp Business API adapter (opt-in/config-driven), Email & Web Push notifications, minimum discount threshold, deduplication, admin approval, delivery logs (`SocialLog`).
- **Admin Dashboard:** Analytics overview, Deal CRUD & Bulk Import, Categories/Subcategories, Brands, Stores, Coupons, Bank Offers, Sale Events, Blog, Quizzes, Users, Affiliate Links, SEO & Homepage Settings, Automation Schedules, Failed Import & Expired Deal Review, Audit Logs (`AdminAuditLog`).
