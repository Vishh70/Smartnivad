# SmartNivad — Real-Time Upgrade Progress

**Branch:** `feature/realtime-upgrade` (checkpoint branch: `backup/pre-realtime-upgrade` @ `a1b9a0c`)
**Last Updated:** 2026-12-16

---

## Phase Overview

| Phase | Title                             | Status          | Notes                                                                                           |
| ----- | --------------------------------- | --------------- | ----------------------------------------------------------------------------------------------- |
| 1     | Foundation and Security           | Done            | Backup branch, Serwist SW `NetworkOnly` fix, CSP `wss:`, API auth hardening                     |
| 2     | Real-Time Notifications           | Done            | NextAuth-scoped HMAC channels, authenticated SSE stream, Web Push + 410 cleanup                 |
| 3     | Intelligent Price Monitoring      | Done            | Adaptive priority scoring, exponential backoff, per-provider spacing, `pg_cron` evaluation      |
| 4     | Live Marketplace                  | Done            | Public `public_deals` Broadcast + visibility-aware snapshot fallback, cross-tab wishlist sync   |
| 5     | AI Chatbot Streaming              | Done            | Gemini `generateContentStream` SSE + Abort/timeout/retry + Postgres shared rate limiter         |
| 6     | Intelligent Deal Verification     | Done            | Explainable 0–100 quality score, anomaly detection (inflated MRP / >75% glitch), review routing |
| 7     | Real-Time Admin Dashboard         | Done            | Admin-only `/api/admin/live` SSE + `AdminLiveMonitor` live health, queues & provider usage      |
| 8     | Final Verification and Deployment | Done (Local QA) | 102 unit + 43 Playwright (E2E/a11y/responsive) passed; superseded by Phase 9                    |
| 9     | Production Hardening & Readiness  | Done (Local)    | 0 npm vulns, RLS SQL, private SSE-only auth, `origin/main` ancestor check, 149/149 tests passed |

---

## True Real-Time vs. Near-Real-Time Polling Distinction

- **True Push / Streaming Real-Time:**
  - **Public Deal Updates (when Supabase Realtime is configured):** Supabase Realtime Broadcast (`public_deals` channel over `wss://`) pushed via HTTPS REST from `price-monitor.ts`, `/api/cron/clean-expired`, and admin deal updates (`deals/actions.ts`) for strictly public `PUBLISHED` catalog events only.
  - **Private User Notifications:** Strictly NextAuth-authenticated SSE (`/api/notifications/stream`) backed by in-process `realtimeBus`, cross-tab same-origin `BroadcastChannel`, and **Web Push (VAPID, HTTPS-only URLs)** via Service Worker (`src/app/sw.ts`). Does **not** subscribe to public Supabase Broadcast or rely on HMAC/secret channel names for authorization.
  - **AI Chatbot:** Progressive token streaming over SSE (`/api/ai/chat`) using `@google/generative-ai` `generateContentStream()`.
  - **Admin Operations Monitor:** Strictly admin-authenticated SSE (`/api/admin/live?mode=stream`) using server-side NextAuth verification and in-process `realtimeBus` (no Supabase Broadcast channel for admin telemetry).
- **Near-Real-Time Polling / Fallback (when Supabase Realtime is unset or as serverless protection):**
  - **Public Deal Sync Fallback:** `useLiveDealsSync` refreshes `/api/deals/live?ids=...` every **45s** only while `!document.hidden` (with `snapshotInFlight` overlap guard, deferred until `window` `"load"` + 1.5s, and immediate refresh on tab focus/visibility restore). This avoids holding open long-lived SSE lambdas for anonymous public visitors on Vercel Hobby.
  - **Notifications DB Multi-Instance Fallback:** `/api/notifications/stream` checks Postgres every 12s while the 50s SSE connection is active (plus 60s fallback poll if `EventSource` disconnects), and pauses when the tab is hidden.

---

## Final Verification Results (After Last Phase 9 Code Edit)

| Check                                             | Result                        | Scope / Details                                                                                                                                                                        |
| ------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                    | Passed                        | 0 errors                                                                                                                                                                               |
| `npm run type-check`                              | Passed                        | `tsc --noEmit` — 0 errors                                                                                                                                                              |
| `npm run test` (Vitest)                           | Passed                        | 18 test files, **106 passed**, 0 failed, 0 skipped (includes 4 new security hardening regression tests)                                                                                |
| `npm run build`                                   | Passed                        | 60 static/dynamic pages built, Serwist SW bundled (`/` First Load JS: `124 kB`; shared First Load JS: `104 kB` gzipped)                                                                |
| `node scripts/check-bundle-size.js`               | Exited 1 (Framework Baseline) | Uncompressed `Initial JS Size: 348.17 KB` vs `300 KB` budget (`101.92 KB` gzipped framework chunks `4bd1b696` + `7802` + `webpack` + `main-app`; pre-upgrade baseline was `347.59 KB`) |
| `npm audit`                                       | Passed                        | **0 vulnerabilities** (`found 0 vulnerabilities` — fixed all 4 high & 15 moderate advisories via compatible upgrades and `package.json` overrides without `--force`)                   |
| `git merge-base --is-ancestor origin/main HEAD`   | Passed (`0`)                  | Confirmed `feature/realtime-upgrade` is a strict descendant of `origin/main` (no unmerged `origin/main` commits missing)                                                               |
| Playwright E2E (`chromium` + `mobile-chrome`)     | Passed                        | **34 passed**, 0 failed, 0 skipped (`--workers=2`; `realtime-upgrade`, `deals`, `navigation`, `admin`, `regression`)                                                                   |
| Playwright Accessibility (`axe-core`, `chromium`) | Passed                        | **3 passed**, 0 failed (`/`, `/deals`, `/compare`)                                                                                                                                     |
| Playwright Responsive (`390px` & `1440px`)        | Passed                        | **6 passed**, 0 failed (`/`, `/deals`, `/compare`)                                                                                                                                     |

---

## Phase 9 Hardening Summary

- **Dependency Vulnerabilities Resolved:** Upgraded `@sentry/nextjs`, `vitest`, and `@vitest/coverage-v8`, plus targeted `package.json` `overrides` (`tmp`, `postcss`, `effect`, `css-what`, `semver`, `glob`, `minimatch`) -> `0` vulnerabilities.
- **Realtime Authorization Hardening:** Eliminated private `user_notif_*` / `admin_ops_*` Supabase Broadcast channels and removed secret channel names from SSE snapshots and client components; restricted Supabase Realtime Broadcast solely to public `PUBLISHED` catalog changes (`public_deals`). Added `scripts/supabase-rls-hardening.sql` to enforce Postgres RLS across all `public` tables.
- **Web Push SSRF Hardening:** Hardened `POST /api/notifications/push` and `src/lib/push.ts` to require `https:` port 443, reject private/reserved/metadata IPv4/IPv6 ranges and `.internal`/`.local` hosts, verify public DNS resolution prior to subscription/send, and bind `web-push` to a custom SSRF-safe `https.Agent` (with `timeout: 5000` and no automatic redirect following).
- **Bundle Size Analysis:** Verified `0 B` of SmartNivad/Supabase application code sits in `rootMainFiles`; the `348.17 KB` uncompressed (`101.92 KB` gzipped) size is strictly Next.js 15 App Router + React 19 DOM core runtime chunks (`4bd1b696`, `7802`, `webpack`, `main-app`), matching the pre-upgrade `main` baseline (`347.59 KB`).

---

## Blockers / Pending External Verification

- Remote hosted keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`) are not present in local `.env.local`; hosted Supabase Realtime WebSocket delivery, live Gemini token streaming, RLS execution on hosted Supabase (`scripts/supabase-rls-hardening.sql`), and live browser Web Push delivery require preview/staging environment configuration.
- `gh` CLI and `vercel` CLI are not installed locally, so PR creation targeting `main`, GitHub Actions CI run confirmation on `feature/realtime-upgrade`, and Vercel Preview deployment/smoke tests require GitHub/Vercel UI or CI credentials.
