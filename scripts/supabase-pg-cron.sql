-- =============================================================================
-- SmartNivad: Optional Supabase Free-Tier pg_cron + pg_net Scheduler Setup
-- =============================================================================
-- Run in Supabase SQL Editor ONLY if deploying to Supabase and upgrading beyond
-- Vercel Hobby's once-daily cron limit. Keep CRON_SECRET in Supabase Vault.
--
-- IMPORTANT:
-- 1. Free-tier Supabase projects pause after 7 days of zero external API/DB
--    requests.
-- 2. Do NOT run the same cron schedule in both vercel.json and pg_cron at the
--    exact same minute, although SmartNivad's PlatformSetting mutex lock safely
--    prevents overlapping price-monitor runs.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Store your production base URL and CRON_SECRET in Supabase Vault first:
-- SELECT vault.create_secret('https://smartnivad.vercel.app', 'smartnivad_base_url');
-- SELECT vault.create_secret('YOUR_CRON_SECRET', 'smartnivad_cron_secret');

-- Adaptive price monitoring every 30 minutes
SELECT cron.schedule(
  'smartnivad-adaptive-price-monitor',
  '*/30 * * * *',
  $$
  SELECT net.http_get(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'smartnivad_base_url') || '/api/cron/update-prices',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'smartnivad_cron_secret')
    ),
    timeout_milliseconds := 10000
  );
  $$
);

-- Expired deal & offer status synchronization every hour
SELECT cron.schedule(
  'smartnivad-clean-expired',
  '15 * * * *',
  $$
  SELECT net.http_get(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'smartnivad_base_url') || '/api/cron/clean-expired',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'smartnivad_cron_secret')
    ),
    timeout_milliseconds := 10000
  );
  $$
);
