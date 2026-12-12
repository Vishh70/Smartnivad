# SmartNivad Remaining Manual Configuration & Credentials

**Branch:** `feature/dealsmagnet-style-marketplace`
**Date:** December 12, 2026

No fake credentials, mock production deals, or simulated third-party API sends were committed. Attach the variables below in **Vercel Project Settings -> Environment Variables** (Preview & Production) and GitHub Repository Secrets where needed.

## 1. Required for Hosting & Production Database

1. **`DATABASE_URL` & `DIRECT_URL`**: Hosted PostgreSQL connection strings (e.g., Neon / Supabase). After attaching, run:
   ```bash
   npx prisma migrate deploy
   npm run seed   # optional starter categories/stores/brands/sample catalog
   ```
2. **`NEXTAUTH_SECRET`**: Cryptographically random 32+ byte secret.
3. **`NEXTAUTH_URL`**: Exact canonical origin (`https://smartnivad.vercel.app` for Production; preview domain for Preview).
4. **`CRON_SECRET`**: Bearer secret shared between Vercel Cron (`vercel.json`) and optional GitHub Actions scheduler (`.github/workflows/external-cron.yml` -> repository secret `CRON_SECRET` + `APP_URL`).
5. **`SUPER_ADMIN_EMAIL` & `SUPER_ADMIN_PASSWORD_HASH`**: Initial admin email and bcrypt hash for `/login`.

## 2. Optional AI, Media & Telemetry Keys

- **`GEMINI_API_KEY`**: Unblocks AI content draft generation (`Admin -> Content Engine`, `/api/ai/chat`, `/api/ai/compare`, `/api/ai/seo`, `/api/ai/summarize`) and `tests/e2e/content-engine.spec.ts:25`. Without it, Content Engine renders an informational setup alert without crashing.
- **`CLOUDINARY_URL`**: Optional managed image uploads.
- **`GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`**: Enables Google OAuth sign-in alongside email/password.
- **`NEXT_PUBLIC_ENABLE_VERCEL_TELEMETRY="true"`**: Optional flag for `@vercel/analytics` and `@vercel/speed-insights` outside auto-detected Vercel builds.

## 3. Affiliate APIs & Social Broadcast Credentials

- **Amazon India Creators API:** `AMAZON_CREATORS_CREDENTIAL_ID`, `AMAZON_CREATORS_CREDENTIAL_SECRET`, `AMAZON_ASSOCIATE_TAG` (defaults to `smartnivad-21`). Until set, CSV/manual verified imports operate normally.
- **Flipkart Affiliate API:** `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`.
- **Telegram Channel Broadcast:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `SOCIAL_POSTING_ENABLED="true"`.
- **WhatsApp Business Cloud API:** `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_ID`.
- **Email & Web Push Price Alerts:** `EMAIL_WEBHOOK_URL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`.

## 4. Vercel Hobby Plan Hosting Note

All `vercel.json` crons are once-daily (`0 0 * * *`, `0 2 * * *`, `0 4 * * *`, `0 6 * * *`) for Vercel Hobby compatibility. For higher-frequency updates on free hosting, enable the schedule trigger in `.github/workflows/external-cron.yml` (and review Vercel Hobby non-commercial terms before monetizing via affiliate commissions).
