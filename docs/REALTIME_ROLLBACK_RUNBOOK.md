# SmartNivad Real-Time Upgrade — Migration, Free-Tier & Rollback Runbook

## 1. Zero-Destructive-Schema Design

- All Phases 1–7 preserve every existing Prisma model, column, and production record without destructive migrations (`DROP`, `TRUNCATE`, or column removals).
- Shared rate limiting reuses `PlatformSetting` (`rl:<sha256>` keys) with an in-memory fallback when `DATABASE_URL` is unavailable.
- Existing `Notification`, `PriceAlert`, `NotificationPreference`, `PriceHistory`, `Deal.reviewQueue`, and `Deal.isPriceStale` fields power all real-time features directly.

## 2. Free-Tier Resource Consumption Budget & Delivery Modes

| Feature                | True Real-Time Mode (Hosted Keys Set)                                                                                      | Serverless Fallback (Keys Unset / Disconnected)                                                                                      | Free-Tier Cap                                         |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| **Public Deal Sync**   | 1 Supabase Realtime Broadcast channel (`public_deals`, `PUBLISHED` deals only) per visible tab; disconnects when hidden    | Visibility-aware snapshot fetch (`/api/deals/live?ids=...`) every 45s with non-overlapping `snapshotInFlight` guard + tab-focus sync | 200 concurrent connections, 100 msg/s, 256 KB payload |
| **User Notifications** | NextAuth-authenticated SSE (`/api/notifications/stream`) + Web Push (`https:`-only VAPID) + cross-tab `BroadcastChannel`   | Visibility-aware SSE reconnect / 60s fallback fetch when hidden/disconnected                                                         | 50s SSE stream cap (< 60s Vercel Hobby timeout)       |
| **AI Chatbot**         | Progressive token streaming over SSE (`/api/ai/chat`)                                                                      | Single JSON response when `stream: false` + clear error/retry recovery                                                               | Postgres-backed shared rate limit (`PlatformSetting`) |
| **Admin Live Monitor** | Strictly NextAuth admin-authenticated SSE (`/api/admin/live?mode=stream`) — zero public/secret Supabase Broadcast channels | Manual "Refresh Now" + visibility-aware reconnect                                                                                    | Strictly gated to verified admins (`401` otherwise)   |
| **Database & Cron**    | Optional `pg_cron` (`scripts/supabase-pg-cron.sql`) or `.github/workflows/external-cron.yml`                               | Daily `vercel.json` cron (`0 0 * * *`, etc.)                                                                                         | 500 MB DB storage, 1 daily cron/path on Vercel Hobby  |
| **Web Push (VAPID)**   | `web-push` VAPID delivery with automatic `404`/`410` subscription cleanup                                                  | In-app notifications remain active without browser push                                                                              | \$0 (native browser Push API)                         |

## 3. Rollback Procedures

### A. Instant Feature Rollback (No Redeploy Required)

1. **Disable Supabase Realtime Broadcast/Client:** Remove `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables. The app automatically reverts to built-in SSE + visibility-aware fallback.
2. **Disable Web Push:** Remove `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in Vercel Environment Variables.
3. **Disable Supabase `pg_cron` (if enabled):**
   ```sql
   SELECT cron.unschedule('smartnivad-adaptive-price-monitor');
   SELECT cron.unschedule('smartnivad-clean-expired');
   ```

### B. Full Code Rollback to Pre-Upgrade Baseline

A backup branch was created before Phase 1 changes:

```bash
git checkout backup/pre-realtime-upgrade
```

Or in Vercel Dashboard: **Deployments → Select previous production deployment → Promote to Production**.

### C. Preview Deployment Verification Checklist (Before Production Promotion)

1. Run [scripts/supabase-rls-hardening.sql](../scripts/supabase-rls-hardening.sql) **in your Staging Supabase database first** and verify Prisma owner-role access, NextAuth logins, and public catalog reads before applying to Production (rollback SQL is included at the bottom of the script).
2. Deploy `feature/realtime-upgrade` as a Vercel Preview deployment.
3. Verify `/api/health` returns `200 OK` (`database: "connected"`).
4. Verify unauthenticated calls to `/api/admin/live`, `/api/notifications/stream`, and `/api/social/metrics` return `401`.
5. Verify `/deals`, `/wishlist`, `/product/[slug]`, and AI Assistant work cleanly on mobile (390px) and desktop (1440px).
6. Verify Service Worker registers cleanly and `/api/notifications` is not served from stale SW cache.
7. Only promote to Production after preview verification passes.
