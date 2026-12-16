# Deployment Guide — SmartNivad

## 1. Environment Variables

Configure all required secrets in Vercel Project Settings (never commit `.env` or secrets):

- `DATABASE_URL` & `DIRECT_URL` (PostgreSQL / Supabase)
- `NEXTAUTH_SECRET` & `NEXTAUTH_URL`
- `CRON_SECRET` (required for `/api/cron/*`)
- `NEXT_PUBLIC_SITE_URL` (e.g., `https://smartnivad.vercel.app`)
- Optional integrations: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AMAZON_CREATORS_CREDENTIAL_ID`, `AMAZON_CREATORS_CREDENTIAL_SECRET`, `AMAZON_ASSOCIATE_TAG`, `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_RECIPIENT_ID`, `CLOUDINARY_URL`, `GEMINI_API_KEY`.

## 2. Database Migration (Safe Additive)

Before deploying to preview/production with a connected PostgreSQL database:

```bash
npx prisma migrate deploy
npx prisma db seed
```

All migrations in `prisma/migrations/20261210000000_dealsmagnet_marketplace_expansion/migration.sql` are strictly additive (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`).

## 2b. Vercel Hobby Plan Compatibility

- All `vercel.json` crons (`0 0 * * *`, `0 2 * * *`, `0 4 * * *`, `0 6 * * *`) run once daily to remain 100% compatible with Vercel Hobby.
- For sub-daily jobs (e.g., every 30 minutes), use `.github/workflows/external-cron.yml` or `cron-job.org` with `CRON_SECRET` and remove the corresponding route from `vercel.json` to prevent duplicate runs.
- Note: Review Vercel Hobby terms if monetizing affiliate traffic commercially.

## 3. Build & Verification Checklist

```bash
npm run lint
npm run type-check
npm run test
npm run build
npm run test:e2e
```

## 4. Branch & Merge Policy

- Development occurs on `feature/dealsmagnet-style-marketplace` (PR #33).
- Merge to `main` only after preview deployment verification with a live PostgreSQL database and explicit approval.
