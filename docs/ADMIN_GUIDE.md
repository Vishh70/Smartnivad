# Admin Guide — SmartNivad

**Admin URL:** `/secure-management-zone-8f3a9b2e7c1d4f6a5b8c9d0e2f1a4b7c6d9e8f3a2b1c4d7e6f9a8b5c2d1e4f3a`  
All admin pages and server actions enforce server-side authentication via `requireAdmin()` (`src/lib/auth.ts`) and NextAuth middleware.

## Modules

1. **Dashboard Overview:** Live counts for total products, active deals, expired deals, coupons, stores, categories, registered users, affiliate clicks, top clicked products, and 24h automation/import summaries.
2. **Deals:** Create, edit, publish/draft, expire, and delete deals.
3. **Coupons:** Create store/category coupons, mark verified status, specify apply instructions & terms, publish/unpublish, delete.
4. **Sale Events:** Schedule upcoming & live sale festivals with start/end dates and store associations.
5. **Automation:**
   - Discovery Engine (dry-run & live keyword discovery)
   - One-Link & Bulk Amazon URL Importer
   - Authorized CSV / JSON Merchant Feed Importer (`triggerFeedImportAction`)
   - Import Queue & Review Queue approval/rejection
   - On-demand Price Refresh batch
6. **Affiliate & Clicks:** Configure store tracking parameters and monitor 24h, 30d, store-wise, and product-wise clicks.
7. **Social Queue:** Set minimum discount threshold (`social_min_discount`), queue approved deals to Telegram/WhatsApp, process pending jobs, inspect delivery logs.
8. **Bank Offers, Categories, Stores, Brands, Quizzes, Blog:** Full CRUD management.
9. **Users & Audit Logs:** Inspect user accounts, toggle roles, view `AdminAuditLog` trail and public `ContactMessage` submissions.
