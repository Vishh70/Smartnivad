# SmartNivad Final Security Audit Report

**Branch:** `feature/dealsmagnet-style-marketplace`
**Audit Date:** December 12, 2026

## 1. Dependency Security Audit (`npm audit`)

### Remediation Summary

- Removed `@vercel/og` (migrated `src/app/api/og/route.tsx` to built-in `next/og`).
- Upgraded `@lhci/cli` to `^0.17.0` and applied semver-compatible `npm audit fix` (including upgrading `@sentry/nextjs` to `10.78.0`).
- Reduced dependency advisories from **71 total** (`6` critical, `38` high, `27` moderate) / **37 production** (`4` critical, `18` high, `15` moderate) down to **18 total** (`0` critical, `5` high, `13` moderate) / **14 production (`--omit=dev`)** (`0` critical, `4` high, `10` moderate).

### Remaining Advisories & Classification

| Package Chain                                                                                            | Severity                     | Scope (`--omit=dev` vs Dev)             | Exploitability / Mitigation in SmartNivad                                                                                                                              |
| -------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `next@15.5.29` -> `postcss@8.4.31`                                                                       | High (`4` advisories)        | Production build-time CSS toolchain     | Requires breaking major upgrade (`next@16.5.1`). PostCSS runs only at build time on trusted first-party CSS; no user-supplied CSS is parsed or stringified at runtime. |
| `prisma@7.10.1` -> `@prisma/config` -> `effect@3.20.0`                                                   | High (`GHSA-7589-6fvf-x4pw`) | CLI / migration config                  | Breaking auto-fix downgrades to `prisma@6.12.0` (incompatible with `prisma.config.ts`). Does not accept untrusted regex/schema input at runtime.                       |
| `cheerio@1.2.0` -> `cheerio-select` / `css-select` / `css-what@6.2.2`                                    | Moderate (`3` advisories)    | Server-side feed/scrape utilities       | Used strictly on allowlisted admin/import URLs; never parses arbitrary untrusted client selectors.                                                                     |
| `@sentry/nextjs@10.78.0` -> `@sentry/bundler-plugins` / `@sentry/webpack-plugin` -> `glob` / `minimatch` | Moderate (`4` advisories)    | Build-time sourcemap bundler            | Runs only during CI/Vercel build against workspace paths.                                                                                                              |
| `vitest` / `@vitest/mocker` / `@vitest/coverage-v8` / `brace-expansion`                                  | Moderate / High (`4` items)  | **Dev-only** (excluded by `--omit=dev`) | Excluded from Vercel production runtime bundles.                                                                                                                       |

### CI Note

In `.github/workflows/security.yml` (line 44), the GitHub Actions NPM Audit job has `continue-on-error: true`, which explains why the GitHub check badge reported green even while local `npm run security:audit` (`npm audit --audit-level=high`) exited with status `1`.

## 2. Application, API & Secrets Verification

- **Critical production vulnerabilities:** `0` (`npm audit --omit=dev`).
- **Admin RBAC enforcement:** Protected admin UI routes (`/secure-management-zone-.../*`) and `/api/secure-management-zone-.../scrape` verify authenticated `ADMIN` session role (`NextAuth` + `requireAdmin()`); Playwright E2E and `verify_full_stack.mjs` verified unauthenticated redirects to `/login` and non-admin user redirect to `/access-denied`.
- **Cron endpoint authorization:** `/api/cron/clean-expired`, `/api/cron/discovery`, `/api/cron/retry-failed`, `/api/cron/update-prices`, and `/api/cron/social-worker` require non-empty `process.env.CRON_SECRET` and exact `Bearer ${CRON_SECRET}` header (`401` returned when missing or invalid, including empty `CRON_SECRET`).
- **Redirect & SSRF safety:** `validateSafeRedirectUrl` and `/go/[slug]` block `javascript:`, non-HTTP(S) schemes, loopback, private RFC 1918 ranges, and cloud metadata endpoints (`amazon-import.test.ts` + `link-resolver.test.ts` + `verify_automation.ts`).
- **Secrets check:** `git ls-files ".env*"` tracks only `.env.example`; `.env.local` is gitignored and absent from version control.
