# API Documentation — SmartNivad

## Public Endpoints

| Endpoint                        | Methods     | Purpose                                                                                                                                                                                                                               | Auth / Rate Limit                             |
| ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `/api/deals/search`             | `GET`       | Database-backed deal search & filtering (`q`, `category`, `subcategory`, `store`, `brand`, `type`, `minPrice`, `maxPrice`, `minDiscount`, `maxDiscount`, `rating`, `minReviews`, `prime`, `availability`, `sort`, `page`, `pageSize`) | Public; 60 req/min/IP                         |
| `/api/search/suggestions`       | `GET`       | Typeahead deal suggestions (`?q=...`)                                                                                                                                                                                                 | Public; 30 req/min/IP                         |
| `/api/deals/[id]/price-history` | `GET`       | Price history points & min/max/avg stats (`?period=30d\|90d\|1y`)                                                                                                                                                                     | Public                                        |
| `/api/wishlist-deals`           | `POST`      | Hydrate saved deal cards from ID array (`{ ids: string[] }`)                                                                                                                                                                          | Public; 30 req/min/IP                         |
| `/api/newsletter`               | `POST`      | Newsletter subscription (`{ email }`)                                                                                                                                                                                                 | Public; 5 req/min/IP                          |
| `/api/contact`                  | `POST`      | Persist Contact Us inquiry (`{ name, email, subject, message }`)                                                                                                                                                                      | Public; 5 req/min/IP                          |
| `/api/auth/register`            | `POST`      | Create public member account (`{ name, email, password }`)                                                                                                                                                                            | Public; 5 req/min/IP                          |
| `/api/auth/[...nextauth]`       | `GET, POST` | NextAuth Credentials & Google OAuth handlers                                                                                                                                                                                          | Public                                        |
| `/go/[slug]`                    | `GET`       | Safe validated affiliate redirect + `DealClick` logging                                                                                                                                                                               | Public; blocks unsafe protocols/private hosts |
| `/api/health`                   | `GET`       | Database & runtime health check                                                                                                                                                                                                       | Public                                        |

## Authenticated User Endpoints

| Endpoint                         | Methods             | Purpose                                                           | Auth               |
| -------------------------------- | ------------------- | ----------------------------------------------------------------- | ------------------ |
| `/api/alerts`                    | `GET, POST, DELETE` | List, create/update, and delete user target-price alerts          | Authenticated User |
| `/api/notifications`             | `GET, PATCH`        | Fetch user notifications & mark read                              | Authenticated User |
| `/api/notifications/preferences` | `GET, PUT`          | Manage Email, Web Push, WhatsApp, Telegram opt-in & `minDiscount` | Authenticated User |

## Cron & Admin Endpoints

| Endpoint                                 | Methods | Purpose                                                       | Auth                                 |
| ---------------------------------------- | ------- | ------------------------------------------------------------- | ------------------------------------ |
| `/api/cron/discovery`                    | `GET`   | Scheduled product discovery batch                             | `Authorization: Bearer $CRON_SECRET` |
| `/api/cron/update-prices`                | `GET`   | Scheduled price & stock re-verification + PriceAlert triggers | `Authorization: Bearer $CRON_SECRET` |
| `/api/cron/clean-expired`                | `GET`   | Marks expired deals and expired bank offers                   | `Authorization: Bearer $CRON_SECRET` |
| `/api/cron/social-worker`                | `GET`   | Dispatches pending Telegram/WhatsApp social queue posts       | `Authorization: Bearer $CRON_SECRET` |
| `/api/secure-management-zone-.../scrape` | `POST`  | Admin on-demand URL/ASIN inspection                           | Admin Session                        |
