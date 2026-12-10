# UI/UX Analysis & Design Specification

## 1. Reference Observations (DealsMagnet)

- **Visual Tone:** Strictly utilitarian, high-information-density white/light-gray shopping interface (`#f4f7fa` canvas, crisp `#ffffff` cards, subtle `1px` borders, `#2e5d8b` / `#1e3a5f` navy-blue header & footer).
- **Zero Marketing Bloat:** No full-screen gradient hero, no floating aurora blobs, no heavy backdrop-blur glassmorphism, no multi-second entrance animations.
- **Header:** Compact (`~64px`), single-row desktop navigation + inline search access; mobile uses hamburger drawer + top search bar + fixed bottom quick-nav dock (`Just In`, `Deal Finder`, `Quiz`, `Coupon`).
- **Card Density:**
  - Desktop homepage tabs show 3-column compact horizontal cards (thumbnail left with circular `% off` badge, title + price + MRP + store badge + `Buy` CTA right).
  - Full feed/finder grids show 4–5 columns on wide screens and 2 columns on mobile/tablet (`360px`–`768px`) with crisp typography and high contrast.
- **Actionable Controls:** Every card highlights price (`₹`), original MRP strikethrough, discount %, store name, relative time (`26 min`), and a bold, unmistakable CTA button.

## 2. SmartNivad Target Design System

To honor DealsMagnet's speed and clarity while keeping SmartNivad's independent brand identity:

- **Color Palette:**
  - Canvas background: `#F6F8FB` (clean light gray)
  - Card & surface: `#FFFFFF` with `1px solid #E2E8F0` border (`border-slate-200`)
  - Primary Brand Header / Accent: `#0F2942` (Deep Navy) & `#1D4ED8` (Royal Blue)
  - Primary CTA Accent: `#FFCC24` (Warm Amber/Gold with `#0F172A` high-contrast text) for Deal CTAs, and `#1D4ED8` for filter/navigation actions
  - Discount / Hot Badge: `#DC2626` (Crisp Red) for discount `%` and Hot labels; `#15803D` (Emerald) for Verified coupons and savings
  - Text: `#0F172A` primary, `#475569` secondary, `#64748B` muted
- **Typography:** `Inter` + `Space Grotesk` (already loaded in `src/app/layout.tsx`) with tight, scannable hierarchy (`14px` card titles, `18px–20px` prices, `24px–30px` page headings).
- **Header & Navigation:**
  - Sticky compact top bar (`h-16` / `64px`) with `SmartNivad` brand mark, inline compact search bar (`Search deals, brands, coupons...` submitting directly to `/deal-finder?q=...` plus live suggestions dropdown), single-row links (`Live Deals`, `Hot Deals`, `Deal Finder`, `Coupons`, `Stores`, `Categories`, `Quiz`, `Blog`), Wishlist icon with count, and Account/Login button.
  - Zero `bg-transparent` / invisible text issues when at scroll `y=0`: solid crisp white or navy header bar at all scroll positions.
- **Card Consistency:**
  - Remove `GlassCard`, `SpotlightCard`, heavy `backdrop-blur`, and slow `0.6s` hover lifts across public storefront pages so rendering is instant and crisp on low-end mobile devices.
  - Ensure all interactive buttons (Wishlist heart, Share, Copy Coupon, View Deal, Pagination, Contact submit) are real, accessible (`>=44px` touch target or clear hit area, proper `aria-label`), and zero dead buttons exist.
- **Responsive Breakpoints Verified:** `360px`, `390px`, `768px`, `1024px`, `1440px`, `1920px` with zero horizontal overflow (`scrollWidth <= innerWidth`).
