# SmartNivad Remaining Manual Configuration & Credentials

**Branch:** `feature/dealsmagnet-style-marketplace`
**Date:** December 12, 2026

No fake credentials, mock production deals, or simulated third-party API sends exist in the codebase.

## 1. Hosted PostgreSQL & Hosting Platform (CRITICAL — Unblocks Preview & Production `/api/health` + Catalog)

Vercel Preview `/api/health` currently returns **`HTTP 503 {"status":"error","database":"disconnected"}`**.

- **Option A (Free PostgreSQL permitting commercial/affiliate usage):**
  - **Neon** (Free tier: 0.5 GB storage, branching for isolated Preview vs Production DBs): https://neon.tech/
  - **Supabase** (Free tier: 500 MB Postgres): https://supabase.com/
  - **Vercel Storage / Marketplace Postgres:** https://vercel.com/marketplace?category=storage
- **Isolation Requirement:** Configure a **separate** `DATABASE_URL` / `DIRECT_URL` for **Preview** (`feature/dealsmagnet-style-marketplace`) vs **Production** (`main`), then run `npx prisma migrate deploy` (+ optional `npm run seed`) against Preview first.
- **Required Variables (Vercel Project Settings -> Environment Variables & GitHub Secrets for `.github/workflows/deploy.yml`):**
  - `DATABASE_URL` (pooled Postgres connection string with SSL enabled, e.g. `?sslmode=require`)
  - `DIRECT_URL` (direct non-pooled Postgres connection string for `prisma migrate deploy`)
  - `NEXTAUTH_SECRET` (random 32+ byte secret)
  - `NEXTAUTH_URL` (`https://smartnivad.vercel.app` for Production; Preview origin for Preview)
  - `CRON_SECRET` (Bearer secret for `/api/cron/*`)
  - `SUPER_ADMIN_EMAIL` & `SUPER_ADMIN_PASSWORD_HASH` (bcrypt hash)
  - **GitHub Deploy Workflow Secrets (`.github/workflows/deploy.yml`):** `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, plus optional `APP_URL` & `CRON_SECRET` if enabling `.github/workflows/external-cron.yml`.

## 2. AI Content Generation, Media & OAuth

- **Google Gemini AI** (unblocks `tests/e2e/content-engine.spec.ts:45` and Admin Content Engine / `/api/ai/*`):
  - Register key: https://aistudio.google.com/apikey (`GEMINI_API_KEY`)
- **Cloudinary** (optional media uploads): https://cloudinary.com/ (`CLOUDINARY_URL`)
- **Google OAuth** (optional Google sign-in): https://console.cloud.google.com/apis/credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)

## 3. Affiliate Networks & Social Notification Channels

- **Amazon India Associates / Creators API:** https://affiliate-program.amazon.in/
  - Variables: `AMAZON_CREATORS_CREDENTIAL_ID`, `AMAZON_CREATORS_CREDENTIAL_SECRET`, `AMAZON_ASSOCIATE_TAG` (defaults to `smartnivad-21`)
- **Flipkart Affiliate Program:** https://affiliate.flipkart.com/
  - Variables: `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`
- **Telegram Bot API:** https://t.me/BotFather
  - Variables: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `SOCIAL_POSTING_ENABLED="true"`
- **WhatsApp Business Cloud API:** https://developers.facebook.com/docs/whatsapp/cloud-api/get-started
  - Variables: `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_ID`
- **Email & Web Push Alerts:** `EMAIL_WEBHOOK_URL`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`

## 4. Vercel Hobby Hosting Plan Compliance Note

All `vercel.json` crons use once-daily schedules (`0 0 * * *`, `0 2 * * *`, `0 4 * * *`, `0 6 * * *`) for Vercel Hobby compatibility, with opt-in `.github/workflows/external-cron.yml` documented for sub-daily updates. Note that **Vercel Hobby is restricted to personal, non-commercial use**; confirm hosting plan eligibility (or upgrade to Vercel Pro when approved) before operating commercial affiliate monetization.
