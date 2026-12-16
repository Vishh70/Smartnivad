# Automation Setup Guide — SmartNivad

## 1. Automatic Deal Collection Pipeline

`Merchant API / Feed / One-Link URL` → `Fetch & Normalize` (`src/lib/affiliate/*`) → `Validate Title/Price/HTTPS URL` → `Calculate Discount` → `Deduplicate by externalId / affiliateUrl` → `Check Stock & Expiry` → `Upsert Deal + PriceHistory` → `Trigger PriceAlert Notifications` → `Optional Social Queue`.

## 2. Supported Ingestion Adapters

- **Amazon Creators API (`src/lib/affiliate/amazon.ts`):**
  - Requires `AMAZON_CREATORS_CREDENTIAL_ID`, `AMAZON_CREATORS_CREDENTIAL_SECRET`, `AMAZON_ASSOCIATE_TAG`.
- **Flipkart Affiliate API (`src/lib/affiliate/flipkart.ts`):**
  - Requires `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`.
- **Authorized CSV / JSON Merchant Feed Importer (`src/lib/affiliate/feed-importer.ts`):**
  - Normalizes approved CSV/JSON merchant exports via `triggerFeedImportAction` in Admin Automation.
- **One-Link & Bulk URL Queue (`src/lib/affiliate/import-service.ts`):**
  - Resolves shortened URLs, extracts ASIN, verifies tracking tag, persists `ImportQueueItem` for retry/audit.

## 3. Scheduled Vercel Cron Jobs (`vercel.json` — Hobby Compatible)

Set `CRON_SECRET` in Vercel environment variables. All Vercel `crons` use once-daily UTC expressions compatible with Vercel Hobby:

- `/api/cron/update-prices` (`0 0 * * *`, 05:30 AM IST): Rechecks oldest verified deals, updates `PriceHistory`, marks stale prices after repeated failures, triggers `PriceAlert` notifications on drops.
- `/api/cron/clean-expired` (`0 2 * * *`, 07:30 AM IST): Marks deals past `expiresAt` and expired bank offers as `EXPIRED`.
- `/api/cron/discovery` (`0 4 * * *`, 09:30 AM IST): Runs bounded keyword discovery (draft/review-queue by default).
- `/api/cron/social-worker` (`0 6 * * *`, 11:30 AM IST): Processes `SocialPostQueue` with exponential retry backoff, duplicate check, cooldown lock, and minimum discount gate.

## 3b. Frequent Sub-Daily Automation on Free Plans (Optional)

Vercel Hobby rejects sub-daily `vercel.json` cron intervals (`*/30 * * * *`). To run frequent social or price checks without upgrading to Vercel Pro:

1. Remove the target endpoint from `vercel.json` -> `crons` first so Vercel and the external scheduler never invoke the same task twice.
2. Enable `.github/workflows/external-cron.yml` (set repo variable `SMARTNIVAD_BASE_URL` and repo secret `CRON_SECRET`, then uncomment `schedule`) or configure `cron-job.org` (free tier) to send `GET https://your-domain/api/cron/social-worker` with header `Authorization: Bearer <CRON_SECRET>`.
3. `/api/cron/social-worker` enforces both `!cronSecret` Bearer validation and a 55-second `PlatformSetting` (`social_worker_last_run_at`) duplicate-run cooldown.

## 4. Social & Notification Channels

- **Telegram:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`
- **WhatsApp Business Cloud API:** `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_ID`
- **Global Toggle:** `SOCIAL_POSTING_ENABLED="true"` (defaults to safe `"false"` in `.env.example`).
