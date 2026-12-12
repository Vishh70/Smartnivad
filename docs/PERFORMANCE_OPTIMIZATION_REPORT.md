# SmartNivad Performance Optimization Report

**Branch:** `feature/dealsmagnet-style-marketplace`
**Updated:** December 12, 2026

## 1. Lighthouse Results (Before vs After)

Measured against the compiled production Next.js server with seeded PostgreSQL product data:

| Metric / Category                 | Baseline | Optimized Run          | Target |
| --------------------------------- | -------- | ---------------------- | ------ |
| Performance                       | 62       | **91**                 | 90+    |
| Accessibility                     | 95       | **100**                | 95+    |
| Best Practices                    | 96       | **100**                | 95+    |
| SEO                               | 92       | **100**                | 95+    |
| First Contentful Paint (FCP)      | —        | **0.8s**               | < 1.8s |
| Largest Contentful Paint (LCP)    | —        | **0.8s**               | < 2.5s |
| Total Blocking Time / Speed Index | —        | **1.7s** (Speed Index) | Fast   |
| Cumulative Layout Shift (CLS)     | —        | **0**                  | < 0.1  |
| TTFB (local production server)    | —        | **40ms**               | —      |

## 2. Optimizations Implemented

1. **Removed Blocking SSR Fade (`src/app/(public)/template.tsx`):** Eliminated `useState(false)` + `style={{ opacity: 0 }}` wrapper around `{children}`, ensuring SSR HTML paints immediately for LCP without a client hydration fade delay or React streaming wrapper around Suspense boundaries.
2. **Scoped Vercel Telemetry (`src/app/layout.tsx`):** Guarded `<Analytics />` and `<SpeedInsights />` behind `VERCEL === "1" || NEXT_PUBLIC_ENABLE_VERCEL_TELEMETRY === "true"` to eliminate 404/MIME console noise in non-Vercel environments.
3. **Typography & Accessibility (`src/app/layout.tsx`, `src/app/(public)/layout.tsx`, `ProductCard.tsx`, `MarketplaceHome.tsx`):** Enabled `display: "swap"` on Next fonts, fixed footer heading hierarchy (`h4` -> `h2`), darkened subtle muted text (`slate-400`/`slate-500` -> `slate-600`/`slate-300`), and enlarged sidebar quick-tool tap targets (`py-1.5 min-h-[28px]`).
4. **Payload & Bundle Reduction (`src/app/(public)/page.tsx`, `src/components/layout/Navbar.tsx`, `src/components/sections/ProductCard.tsx`):** Bounded homepage SSR deal fetch (`getDeals(48)`), added `priority={idx < 2}` on top above-the-fold product images (`loading="lazy"` on lower cards), dynamically imported `GlobalSearchModal` (`ssr: false`), disabled `refetchOnWindowFocus` in `AuthProvider.tsx`, and memoized per-request `getCategories` / `getStores` via React `cache()` in `src/lib/data.ts`.
5. **Service Worker Strategy (`src/app/sw.ts`):** Switched document navigation runtime caching from `StaleWhileRevalidate` to `NetworkFirst` with `clientsClaim: false` and `navigationPreload: false` to avoid stale SSR HTML hydration mismatches.
