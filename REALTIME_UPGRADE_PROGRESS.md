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
| 8     | Final Verification and Deployment | Done (Local QA) | 102 unit + 43 Playwright (E2E/a11y/responsive) passed; remote preview/Supabase keys pending     |

---

## True Real-Time vs. Near-Real-Time Polling Distinction

- **True Push / Streaming Real-Time:**
  - **Public Deal Updates (when Supabase Realtime is configured):** Supabase Realtime Broadcast (`public_deals` channel over `wss://`) pushed via HTTPS REST from `price-monitor.ts`, `/api/cron/clean-expired`, and admin deal updates (`deals/actions.ts`).
  - **Private User Notifications:** NextAuth-authenticated SSE (`/api/notifications/stream`) backed by in-process `realtimeBus` + HMAC-signed Supabase Realtime wakeup channels (`user_notif_<hmac>`), cross-tab `BroadcastChannel`, and **Web Push (VAPID)** via Service Worker (`src/app/sw.ts`).
  - **AI Chatbot:** Progressive token streaming over SSE (`/api/ai/chat`) using `@google/generative-ai` `generateContentStream()`.
  - **Admin Operations Monitor:** Admin-authenticated SSE (`/api/admin/live?mode=stream`) + `admin_ops_<hmac>` Broadcast channel.
- **Near-Real-Time Polling / Fallback (when Supabase Realtime is unset or as serverless protection):**
  - **Public Deal Sync Fallback:** `useLiveDealsSync` refreshes `/api/deals/live?ids=...` every **45s** only while `!document.hidden` (with `snapshotInFlight` overlap guard, deferred until `window` `"load"` + 1.5s, and immediate refresh on tab focus/visibility restore). This avoids holding open long-lived SSE lambdas for anonymous public visitors on Vercel Hobby.
  - **Notifications DB Multi-Instance Fallback:** `/api/notifications/stream` checks Postgres every 12s while the 50s SSE connection is active (plus 60s fallback poll if `EventSource` disconnects), and pauses when the tab is hidden.

---

## Final Verification Results (After Last Code Edit)

| Check                                             | Result                               | Scope / Details                                                                                                                                                                                |
| ------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                    | Passed                               | 0 errors, 0 warnings                                                                                                                                                                           |
| `npm run type-check`                              | Passed                               | `tsc --noEmit` — 0 errors                                                                                                                                                                      |
| `npm run test` (Vitest)                           | Passed                               | 17 test files, **102 passed**, 0 failed, 0 skipped                                                                                                                                             |
| `npm run build`                                   | Passed                               | 60 static/dynamic pages built, Serwist SW bundled, 0 warnings (`/` First Load JS: `124 kB`)                                                                                                    |
| `node scripts/check-bundle-size.js`               | Exited 1 (`continue-on-error` in CI) | Pre-existing uncompressed `Initial JS Size: 348.17 KB` vs `300 KB` budget (`+0.58 KB` vs baseline `347.59 KB`)                                                                                 |
| `npm run security:audit`                          | Exited 1                             | 19 pre-existing vulnerabilities (15 moderate, 4 high: `effect`/`prisma`, `postcss`/`next`, `vitest`, `cheerio`, `glob`, `semver`); 0 new advisories from `@supabase/supabase-js` or `web-push` |
| Playwright E2E (`chromium` + `mobile-chrome`)     | Passed                               | **34 passed**, 0 failed, 0 skipped (`realtime-upgrade`, `deals`, `navigation`, `admin`, `regression`)                                                                                          |
| Playwright Accessibility (`axe-core`, `chromium`) | Passed                               | **3 passed**, 0 failed (`/`, `/deals`, `/compare`)                                                                                                                                             |
| Playwright Responsive (`390px` & `1440px`)        | Passed                               | **6 passed**, 0 failed (`/`, `/deals`, `/compare`)                                                                                                                                             |

---

## Blockers / Pending External Verification

- Remote hosted keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`) are not present in local `.env.local`; hosted Supabase Realtime WebSocket delivery, live Gemini token streaming, and live browser Web Push delivery require preview/staging environment variables.
- Vercel CLI is not installed locally; preview deployment requires pushing `feature/realtime-upgrade` to GitHub (and/or Vercel GitHub integration / CI).
