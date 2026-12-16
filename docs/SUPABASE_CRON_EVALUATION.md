# Supabase Cron (`pg_cron` + `pg_net`) Free-Tier Evaluation for SmartNivad

## Summary

SmartNivad's [vercel.json](file:///v:/smartnivad/vercel.json) runs daily cron jobs (`0 0 * * *`, `0 2 * * *`, `0 4 * * *`, `0 6 * * *`) to stay compatible with **Vercel Hobby** (which restricts Vercel Cron to 1 invocation/day per job).

## Free-Tier Comparison

| Scheduler Option                         | Cost                                   | Max Frequency                | Secrets Handling            | Reliability / Caveats                                                                      |
| ---------------------------------------- | -------------------------------------- | ---------------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| **Vercel Cron (Hobby)**                  | Free                                   | Once daily per job           | Automatic `CRON_SECRET`     | Insufficient for 15–30 min adaptive price monitoring                                       |
| **Supabase `pg_cron` + `pg_net`**        | Free                                   | Sub-hour (`*/15`, `*/30`)    | `vault.decrypted_secrets`   | Runs inside Postgres; free-tier project pauses after 7 days of zero external traffic       |
| **GitHub Actions (`external-cron.yml`)** | Free (public repo / 2,000 min private) | Every 15–30 min (`schedule`) | GitHub `CRON_SECRET` secret | Already templated in `.github/workflows/external-cron.yml`; 3–10 min cron jitter on GitHub |

## Recommendation

- Keep `vercel.json` as the baseline daily safety net.
- Use **Supabase `pg_cron` + `pg_net`** (see `scripts/supabase-pg-cron.sql`) **or** `.github/workflows/external-cron.yml` to invoke `/api/cron/update-prices` every 30 minutes and `/api/cron/clean-expired` hourly.
- SmartNivad's `PlatformSetting` mutex lock (`cron_price_monitor_lock`), cooldown guards (`15m` high-demand / `60m` standard), exponential failure backoff, and per-provider spacing (`1100ms` Amazon / `550ms` Flipkart) prevent overlapping runs and excessive retailer API calls regardless of which scheduler triggers the route.
