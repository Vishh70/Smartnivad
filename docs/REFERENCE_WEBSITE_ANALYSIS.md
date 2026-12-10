# Reference Website Analysis — DealsMagnet

**Target URL:** https://www.dealsmagnet.com/  
**Inspection Date:** 2026-12-10  
**Method:** Headless Chromium (Playwright) inspection of publicly accessible pages, DOM, stylesheets, scripts, network requests, JSON-LD, `robots.txt`, and `sitemap`.

---

## 1. Open-Source & Technology Stack Findings

- **Open-Source Repository:** No official open-source repository for DealsMagnet was found via public web search. All SmartNivad implementations are written independently.
- **Publicly Listed Tech Stack (verified on `/Credits`):**
  - Backend Framework: **CodeIgniter** (PHP MVC framework)
  - CSS Toolkit: **Bootstrap** (`edited-bootstrap.min.css`)
  - JS Library: **jQuery**
  - Form/UI Plugins: **Select2** (multi-select/searchable dropdowns), **SweetAlert** (alerts), **BxSlider** (homepage slider), **Trumbowyg** & **TinyMCE** (HTML editors)
  - Icons: **Font Awesome**, Flaticon
  - CDN / Edge: **Cloudflare** (`mod_pagespeed_beacon` also observed)
  - Analytics / Search: Google Tag Manager / GA4 (`G-WZ97SJZRCK`), Microsoft Clarity, Google Programmable Search (`/search/#gsc.tab=0&gsc.q=...`)

---

## 2. Publicly Observed URL Structure & Navigation

| Surface               | Observed URL                                                                               | HTTP Status  | Purpose                                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Homepage              | `/`                                                                                        | 200          | Tabbed deal feed (`Live Deals`, `Hot Deal`, `Coupons`), Sale banner, embedded Deal Finder, Top Categories, Top Stores, Trending Coupons, Trending Deals                                                                         |
| Live Deals            | `/new`, `/new?page=2`                                                                      | 200          | Chronological latest deals grid with pagination                                                                                                                                                                                 |
| Hot Deals             | `/hotdeals`                                                                                | 200          | Curated hot deals feed                                                                                                                                                                                                          |
| Amazon Deal Finder    | `/amazon-deal-finder/`                                                                     | 200          | Filterable search by keyword, category, discount range, min/max price, sort order, Prime toggle, Top Brand toggle, minimum rating, brand tags, page number                                                                      |
| Deal Detail           | `/deal/<slug>-<shortId>`                                                                   | 200          | Product image, `#Hotdeal` badge, Offer Price, MRP, Discount %, Store logo, `Get Deal` CTA (redirects to merchant), WhatsApp/Telegram share, About bullets, Pricing Details summary, tags, breadcrumbs, More deals from category |
| Coupons Index         | `/coupons`                                                                                 | 200          | Search input (`#KeyFilter`), Top Categories, Top Stores (`View All ->`), Trending Coupons with `Show Coupon` CTA                                                                                                                |
| Store Coupons         | `/coupons/<store>` (e.g. `/coupons/dominos`, `/coupons/amazon`)                            | 200          | Merchant-specific coupon cards                                                                                                                                                                                                  |
| Coupon Detail         | `/coupon/<slug>-<id>`                                                                      | 200          | Individual coupon terms and redemption                                                                                                                                                                                          |
| Store Directory       | `/store`                                                                                   | 200          | Alphabetical grid of stores with logos and `Get Offers` buttons (`/stores` returns 404)                                                                                                                                         |
| Store/Category Offers | `/offers/<slug>` (e.g. `/offers/amazon`, `/offers/flipkart`, `/offers/dining-and-serving`) | 200          | Store/category intro, WhatsApp/Telegram alert links, active deal cards                                                                                                                                                          |
| Brand Page            | `/brand/<slug>`                                                                            | 200          | Brand-filtered deals                                                                                                                                                                                                            |
| Quiz Answers          | `/quiz`, `/amazon-quiz-answers`, `/flipkart-answers`                                       | 200          | Daily quiz answer posts + pagination + FAQ accordion                                                                                                                                                                            |
| Blog                  | `/blog`, `/blog/<slug>`                                                                    | 200          | Guides, sale event explainers (e.g., Amazon Great Indian Festival), pagination                                                                                                                                                  |
| Sale Event Landing    | `/flipkart-big-billion-days`, `/blog/amazon-great-indian-festival-sale`                    | 200          | Dedicated sale event guides/highlights                                                                                                                                                                                          |
| Sitemap (HTML)        | `/sitemap`                                                                                 | 200          | Collapsible directory of Top Pages, Stores, Offers by Stores, Coupons by Stores, Categories, Brands, Tags                                                                                                                       |
| Legal / Info          | `/Aboutus`, `/Contact`, `/PrivacyPolicy`, `/ToS`, `/Credits`, `/Disclaimer`                | 200          | Informational and legal pages                                                                                                                                                                                                   |
| Affiliate Redirect    | `/Redirect/?url=...&key=...`                                                               | 302/redirect | Outbound redirect tracking endpoint                                                                                                                                                                                             |
| Custom 404            | Any unmatched path (e.g., `/stores`, `/categories`, `/deals`)                              | 404          | Branded `Oops! 404 Not Found` with `Take Me Home` button                                                                                                                                                                        |

---

## 3. Observed Network & XHR Endpoints

During browser navigation across `/` and `/amazon-deal-finder/`:

- `POST /PublicUser/GetAllTags` — loads tag autocomplete/suggestions
- `POST /amazon-deal-finder/GetActiveCategoryByParentId/0` — dynamically loads hierarchical category options by `parentId`
- `POST /mod_pagespeed_beacon` — PageSpeed asset optimization beacon
- `GET /Redirect/?url=<encoded>&key=<source>` — click-attributed outbound link redirection

---

## 4. SEO, Metadata & Structured Data

- **Typography & Theme:** `Montserrat, sans-serif`, `theme-color: #2e5d8b`, light tinted gray background (`rgba(46, 93, 139, 0.063)`), dark gray body text (`rgb(33, 37, 41)`).
- **JSON-LD Schemas Observed:**
  - `WebSite` with `SearchAction` (`potentialAction`)
  - `Organization` with `sameAs` social profile links
  - `WebPage`
  - `ItemList` with `SiteNavigationElement` on feed pages
  - `BreadcrumbList` on store/deal pages
- **Meta Tags:** Dynamic `<title>`, `description`, `keywords`, canonical `<link rel="canonical">`, Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:site_name`), Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`).

---

## 5. Responsive Layout Observations

- **Desktop (1440px):**
  - Single-row compact navbar (65px height, `#2e5d8b` navy-slate) with brand logo, 6 primary links, and search trigger.
  - 3-column horizontal-split deal cards inside the tabbed container (`Live Deals`, `Hot Deal`, `Coupons`) on homepage; 4-column vertical deal cards on `/new`, `/hotdeals`, `/offers/*`.
  - Sticky bottom utility bar (`Just In`, `Deal Finder`, `Quiz`, `Coupon`).
- **Tablet (768px) & Mobile (390px):**
  - Left hamburger drawer toggle (`☰`) + centered brand logo + right search icon.
  - Full-width stacked horizontal deal cards (thumbnail left with circular `% off` badge, title + price + store + `Buy` CTA right).
  - Bottom fixed tab bar for 1-tap navigation (`Just In`, `Deal Finder`, `Quiz`, `Coupon`).
