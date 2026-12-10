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

## 3. Scheduled Vercel Cron Jobs (`vercel.json`)

Set `CRON_SECRET` in Vercel environment variables:

- `/api/cron/update-prices` (`0 0 * * *`): Rechecks oldest verified deals, updates `PriceHistory`, marks stale prices after repeated failures, triggers `PriceAlert` notifications on drops.
- `/api/cron/clean-expired` (`0 2 * * *`): Marks deals past `expiresAt` and expired bank offers as `EXPIRED`.
- `/api/cron/discovery` (`0 4 * * *`): Runs bounded keyword discovery (draft/review-queue by default).
- `/api/cron/social-worker` (`*/30 * * * *`): Processes `SocialPostQueue` with exponential retry backoff, duplicate check, and minimum discount gate.

## 4. Social & Notification Channels

- **Telegram:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`
- **WhatsApp Business Cloud API:** `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_ID`
- **Global Toggle:** `SOCIAL_POSTING_ENABLED="true"` (defaults to safe `"false"` in `.env.example`).
