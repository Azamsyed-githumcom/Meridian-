# Hammer Industrial - Next Phase Report

**Report date:** 2026-12-23

## Executive Summary

- The nine migration files were reviewed sequentially and their dependencies are documented.
- The frontend production build passes.
- Live migration execution and live role/storage testing were not possible in this environment.
- Supabase CLI, `psql`, Docker and Podman are not installed.
- No production Supabase project, credentials or disposable database were available.
- The static catalogue remains independent and contains 2,707 products.
- No service-role key is referenced in frontend code.
- Cart remains legitimate temporary browser state.
- Several business-workflow routes remain explicitly unsupported and return HTTP 501 instead of displaying fake success.

## 1. Database Validation Status

| Check | Result |
|---|---|
| Migration-by-migration syntax review | Complete statically |
| Fresh database execution | **Not tested** |
| Supabase SQL Editor execution | **Not tested** |
| Auth schema dependency | Statistically verified; requires live `auth.users` |
| Storage schema dependency | Statistically verified; requires live Supabase Storage schema |
| Ordered migration execution | Correct numeric order |
| Live PostgreSQL execution | Not possible: no `psql`, Docker or Podman |

The required order is:

1. `001_extensions_and_helpers.sql`
2. `002_profiles_and_suppliers.sql`
3. `003_categories_and_products.sql`
4. `004_commerce_tables.sql`
5. `005_functions_and_rpcs.sql`
6. `006_triggers.sql`
7. `007_storage_policies.sql`
8. `008_rls_policies.sql`
9. `009_indexes_and_grants.sql`

Do not execute these migrations against a production project until a disposable Supabase project or local PostgreSQL instance has passed a fresh run.

## 2. Static Migration Review Findings

### Migration 001

Status: likely valid.

- Creates the `user_role` enum safely.
- Creates reference sequences and helper functions.
- Defines slugs and timestamps used by later migrations.

Potential live-Supabase check:

- Confirm `gen_random_uuid()` is available in the Supabase PostgreSQL environment.
- Confirm `auth.uid()` resolves for later RLS and trigger functions.

### Migration 002

Status: corrected, but live execution required.

- `profiles.country` was added.
- Auth signup trigger creates buyer/supplier profiles and supplier records.
- Privilege triggers prevent normal users from changing roles, active state or email.
- Public supplier view is granted to anonymous and authenticated users.

Security requirement:

- Only SQL Editor/service-role provisioning or a separately protected server process should promote users to `ADMIN`.
- The frontend must never call `promote_user_to_admin`.

### Migration 003

Status: one workflow behavior needs live validation.

- Category `icon`, `image_url` and `image` columns are present.
- Products have the publication status constraint.
- Supplier insert/update trigger checks supplier ownership and role.
- Specifications are included in the content-change re-review logic.

Media re-review still needs verification:

- `review_product_media_change()` updates `products` from a media table trigger.
- The product guard trigger may restore the old approved status unless the media trigger sets `app.rpc=on`.
- This behavior should be validated with a disposable database before production use.

### Migration 004

Status: corrected, live execution required.

- `quotation_items.metadata` was added.
- Circular quotation/order foreign key is guarded.
- Cart, notification, message, payout and activity tables are defined.
- Several `product_id` and `product_id`-related fields are text columns rather than foreign keys because static JSON products may share the domain.

### Migration 005

Status: requires live behavioral testing.

- Supplier submission checks role and ownership.
- Admin review and publication functions check `is_admin()`.
- The buyer/supplier quotation functions are protected with role and ownership checks.
- `set_inquiry_status` was added to avoid direct writable inquiry updates.

Live verification is needed for function search paths, grants and `set_config()` behavior.

### Migration 006

Status: likely valid.

- Updated-at triggers are explicitly dropped before recreation.
- Buyer inquiry/quotation linking runs after profile creation.
- Supplier settings are created after supplier insertion.

### Migration 007

Status: live Storage testing required.

- Product image, document and inquiry attachment buckets are private or protected.
- Product file paths are tied to product UUID folders.
- Public image reads require the product image row and public product status.
- Documents require ownership or administrator access.

An incomplete workflow remains:

- Anonymous inquiry attachment upload policy allows any UUID-prefixed folder.
- A buyer can still upload a file into an arbitrary UUID folder.
- It does not prove that the attachment belongs to a specific inquiry.
- Production use should create the inquiry or obtain an upload token before attachment upload.

### Migration 008

Status: RLS structure is present, but live role testing is required.

RLS is enabled for profiles, suppliers, products, media, documents, reviews, inquiries, quotations, items, orders, events, cart, notifications, conversations, messages, payouts, settings and activity logs.

Policies should isolate:

- Buyer records through `buyer_id`, authenticated email or buyer-specific access functions.
- Supplier records through `supplier_id` or `auth.uid()`.
- Administrator records through `is_admin()`.
- Public product visibility through approved and published status.

### Migration 009

Status: likely valid; live grant behavior required.

- Public and supplier indexes are created.
- Commerce, notification and message indexes are created.
- Public and authenticated API grants are present.
- Sensitive internal functions are revoked from public roles.

Potential issue:

- Broad `grant select, insert, update, delete on all tables` is followed by RLS and trigger enforcement.
- It is safe only if RLS is correctly enabled and every table has policies.

## 3. Security Testing Status

No live security testing was performed.

| Test | Static result | Live result |
|---|---|---|
| Buyer cannot read another buyer | Policies exist | Not tested |
| Supplier cannot read another supplier | Policies exist | Not tested |
| Supplier cannot approve own product | Admin RPC required | Not tested |
| Buyer cannot insert a supplier product | Supplier-role trigger/RLS | Not tested |
| User cannot grant self ADMIN | Privilege trigger protects role/active/email | Not tested |
| Private documents are protected | RLS and Storage policies exist | Not tested |
| Inquiry attachments are protected | Partial; ownership binding incomplete | Not tested |
| Storage replacement/deletion is controlled | Owner/admin storage policies exist | Not tested |

## 4. Product Workflow Status

The intended workflow is:

1. Supplier submits a product.
2. Insert/update trigger forces non-admin submissions to `PENDING`.
3. Supplier can edit `DRAFT`, `PENDING` or `REJECTED` products.
4. Editing an approved product should change status to `PENDING` and remove publication.
5. Admin approves or rejects through `admin_review_product`.
6. Admin approval sets `APPROVED` and `is_published=true`.
7. Public queries only return approved/published products.
8. Admin can publish/unpublish using `admin_set_product_publication`.

Outstanding live checks:

- Confirm specifications trigger re-review.
- Confirm media/document modifications trigger re-review.
- Confirm the approved-product publication database constraint cannot be bypassed.
- Confirm suppliers cannot call admin review/publication RPCs.
- Confirm buyers cannot call supplier submission or admin review RPCs.

## 5. Remaining 501 Feature Routes

The central API dispatcher now returns HTTP 501 for unmatched routes. Existing frontend calls that still require implementation include:

### Cart synchronization

- Buyer saved/cart pages
- `/account/saved`
- Authenticated cart merge and server cart CRUD
- Temporary browser cart can remain as a guest fallback

### Orders

- `/account/orders`
- `/buyer/orders`
- `/admin/orders`
- `/dashboard/orders`
- `/dashboard/orders/:id/status`
- Checkout and order creation

### Quotations

- `/buyer/quotations/:id/status`
- `/dashboard/quotations`
- `/dashboard/quotations/:id/respond`
- `/dashboard/quotations/:id/status`
- Admin lead-quotation and registered-buyer-quotation operations

The SQL RPCs for supplier responses/status already exist and need frontend routing and live testing.

### Messages

- `/dashboard/messages`
- `/dashboard/messages/:id/reply`
- Buyer and supplier conversation loading
- Read/unread state and notifications

### Notifications

- `/dashboard/overview`
- `/dashboard/notifications/:id/read`
- `/dashboard/notifications/read-all`
- Supplier/buyer/admin notification lists

### Payouts

- `/dashboard/payouts`
- Payout listing and request workflows
- Admin payout review

Payout amounts are calculated from paid orders. Real bank transfer execution still requires an external payment or payout provider.

### Inquiry Attachments

- Careers, contact and product inquiry form attachments
- Inquiry-to-quotation linking
- Authorized download and deletion

## 6. Implementation Plan

### Cart synchronization

1. Keep the browser cart for anonymous visitors.
2. On successful login, merge guest items into `cart_items`.
3. Use `upsert(user_id, product_id)` for quantities.
4. Reconcile static and dynamic product identifiers separately.
5. After merge, keep the browser cart as a local cache or clear it.

### Orders

1. Create an order only from an accepted quotation or secure checkout operation.
2. Use a database RPC or transaction to insert order and order items atomically.
3. Restrict order visibility to buyer, supplier and admin.
4. Move status and payment updates into dedicated RPCs.
5. Preserve immutable buyer-facing order totals.

### Quotations

1. Route public and registered inquiries through `create_inquiry`/`create_quotation`.
2. Grant suppliers only access to their own records.
3. Route buyer response/acceptance through `accept_quotation` or dedicated RPCs.
4. Route supplier response/status through the existing supplier RPCs.
5. Route admin lead operations through admin-only RPCs.

### Messages

1. Create conversations only for existing quotations/orders or explicit authorized inquiries.
2. Route replies through `reply_conversation`.
3. Route read status through `mark_conversation_read`.
4. Add Realtime subscriptions for unread and message updates only after RLS is verified.

### Notifications

1. Implement owned notification list queries.
2. Implement mark-one-read and mark-all-read RPCs or RLS-safe updates.
3. Add notification triggers after real business events.
4. Do not report success unless the database operation succeeds.

### Payouts

1. Require supplier role.
2. Calculate paid order revenue server-side.
3. Calculate reserved and available balances server-side.
4. Create payout through `request_payout`.
5. Restrict processing/rejection to administrators.
6. Integrate an external payment provider only when credentials and legal review are available.

### Inquiry attachments

1. Create the inquiry first.
2. Upload under an inquiry UUID folder.
3. Store `attachment_path` only after upload succeeds.
4. Sign private downloads for authorized supplier/buyer/admin access.
5. Restrict replacement/deletion to the owner/admin and require an inquiry relationship.

## 7. Performance Findings

Existing full-table or broad query patterns include:

- `fetchRows("products", "*")`
- `fetchRows("profiles", "*")`
- `fetchRows("suppliers", "*")`
- `fetchRows("quotations", "*")`
- `fetchRows("orders", "*")`
- `fetchRows("inquiries", "*")`
- `fetchRows("order_items", "*")`
- `fetchRows("quotation_items", "*")`

Required improvements:

1. Replace public product full-table loads with count + range queries.
2. Add `status/is_published/category_id/published_at` server filtering.
3. Filter buyer/supplier/admin dashboard records in SQL.
4. Add range pagination to products, quotations, orders, inquiries and notifications.
5. Select only required columns rather than `*`.
6. Replace UI-side joins where possible with focused joins or RPC result shapes.
7. Add cache headers or short client caching for public category/product lists.
8. Keep static catalogue loading and filtering independent of Supabase.

The static 2,707-product JSON catalogue remains independent and is loaded from `public/catalogue/products.json`.

## 8. What Was Completed

- Read-only SQL migration review.
- Ordered migration dependency review.
- Critical SQL mismatch corrections in the current implementation.
- Role and publication constraint review.
- Static/dynamic catalogue integration review.
- API 501 route inventory.
- Full-table query inventory.
- Workflow implementation plan.
- Production build verification.
- Report prepared as a repository file.

## 9. What Was Not Tested

- Actual migration execution on fresh PostgreSQL/Supabase.
- Live anonymous/buyer/supplier/admin RLS behavior.
- Storage upload, overwrite and deletion behavior.
- Live auth trigger behavior.
- Live RPC grant behavior.
- Live product submission-to-publishing workflow.
- Browser route testing with separate accounts.
- Load testing and real pagination response measurements.

## 10. Exact Supabase Steps

1. Create a disposable Supabase project. Do not start with production.
2. Enable email/password authentication.
3. Add local and deployed redirect URLs.
4. Execute migrations 001 through 009 in the exact documented order.
5. Stop and correct any SQL error before continuing.
6. Verify all public tables have RLS enabled.
7. Verify the three private/protected Storage buckets exist.
8. Create separate anonymous, buyer, supplier and admin test users.
9. Test role isolation and product moderation.
10. Test private document and attachment download policies.
11. Test approved/pending/rejected/unpublished product visibility.
12. Only after all disposable tests pass, open the SQL migration execution against production.

## 11. Production Environment Variables

Create `.env.local` locally:

```text
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

Never expose `SUPABASE_SERVICE_ROLE_KEY` or another privileged secret in:

- `.env.local`
- `VITE_*` variables
- Browser JavaScript
- GitHub repository files
- Vite builds

## 12. Final Status

The implementation is suitable for code review and further development, but **not ready for a production migration claim** until it is executed in a disposable Supabase/PostgreSQL environment and role/storage tests pass.
