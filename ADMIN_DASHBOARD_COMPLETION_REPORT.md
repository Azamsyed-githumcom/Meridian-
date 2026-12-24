# Admin Dashboard Completion Report

**Report date:** 2026-12-24

## 1. Scope

This phase completed the previously unsupported or incomplete administrator dashboard API operations.

- Preserved the existing admin navigation, page layouts, forms, and route structure.
- Preserved existing product, supplier, overview, navigation-count, authentication, and admin-guard behavior.
- Preserved the static catalogue at `public/catalogue/products.json` with 2,707 products.
- Added no service-role key, no client-side privileged secret, no plaintext password storage, and no RLS weakening.
- All new admin operations call `requireRole("ADMIN")` before accessing or modifying data and rely on the existing administrator RLS policies and protected RPCs.

Out of scope for this report are the remaining buyer/supplier-facing 501 routes documented in `NEXT_PHASE_REPORT.md`, such as supplier dashboard orders/quotations/messages/payouts and buyer order creation.

## 2. Implemented Admin Operations

### Categories

**Service:** `src/services/categories.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/categories` | Returns camelCase categories ordered by `position`, including `_count.products`. |
| POST | `/admin/categories` | Validates name, description, image URL/path, generates a unique slug, assigns the next position when omitted, and stores both `image` and `image_url`. |
| PATCH | `/admin/categories/:id` | Validates and preserves omitted fields, checks slug uniqueness, updates image columns and position, and returns the refreshed category. |
| DELETE | `/admin/categories/:id` | Prevents deletion with HTTP 422 when products are assigned, then deletes the category. |

Category image mapping now accepts either `image` or legacy `image_url` values.

### Registered Buyers

**Service:** `src/services/buyers.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/buyers` | Returns buyer accounts with inquiry, quotation, order, and non-cancelled order-value metrics. Rows are matched by `buyer_id` first and buyer email as fallback. |
| GET | `/admin/buyers/:id` | Returns the buyer record plus their inquiries, quotations, and orders. |
| POST | `/admin/buyers/:id/suspend` | Updates the buyer `active` flag; defaults to toggling when `active` is omitted. |
| DELETE | `/admin/buyers/:id` | Deletes a buyer through the existing protected `admin_delete_account` RPC. |

Buyer updates are constrained by both account ID and `role = 'BUYER'`.

### Orders

**Service:** `src/services/orders.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/orders` | Returns mapped admin orders, status counts, and summary values. Supports optional `status` and `paymentStatus` filters. Cancelled orders are excluded from total value. |
| PATCH | `/admin/orders/:id/status` | Validates status and updates through the existing `update_order_status` RPC, including optional note, tracking number, and carrier. |
| PATCH | `/admin/orders/:id/payment` | Validates payment status and updates through the existing `update_order_payment` RPC, including optional note. |

The existing RPCs remain responsible for order events, notifications, and authorization checks.

### Lead Users

**Service:** `src/services/quotations.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/lead-users` | Groups quotation requests using `leadCustomerKey`, returns directory metrics, supports search, sorting (`recent`, `oldest`, `name`, `requests`), and clamps page/limit pagination. |
| GET | `/admin/lead-users/:id` | Decodes the URI-encoded lead-user key and returns the grouped lead user plus all mapped quotations. Returns 404 when the group does not exist. |

### Quotation Leads

**Service:** `src/services/quotations.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/quotation-leads` | Supports `status`, `source` (`GUEST` or `REGISTERED`), search, sorting (`newest`, `oldest`, `customer`, `status`, `quantity`, `followup`), and pagination. Returns status counts and lead rows. |
| POST | `/admin/quotation-leads/:id/pricing` | Saves a draft or final pricing payload. Validates unit prices, shipping, tax rate, and text lengths; recomputes subtotal, tax, and total server-side. |
| POST | `/admin/quotation-leads/:id/send-pricing` | Requires a linked registered buyer account, saves final pricing, marks the quotation as sent through the dashboard, notifies the buyer, and logs activity. |
| POST | `/admin/quotation-leads/:id/whatsapp-opened` | Requires prepared non-draft pricing and records `whats_app_opened_at`. |
| POST | `/admin/quotation-leads/:id/email-prepared` | Requires prepared non-draft pricing and records `email_prepared_at`. |
| POST | `/admin/quotation-leads/:id/mark-sent` | Requires prepared non-draft pricing and a valid `WHATSAPP` or `EMAIL` channel, records send timestamps, status, decision, notification, and activity. |

Pricing behavior:

- Draft pricing uses `isDraft = true`, sets the quotation to `UNDER_REVIEW / REVIEWING`, and keeps pricing hidden from buyer-facing mapped views.
- Final pricing uses `isDraft = false`, sets the quotation to `QUOTED / QUOTED`, records `responded_at`, and leaves it in `PRICING_PREPARED` until sent.
- Editing pricing clears stale send/decision/channel markers so a changed quote must be marked or sent again.
- Closed, accepted, declined, expired, or order-linked quotations reject further pricing or send operations with HTTP 422.
- The `FOLLOW_UP_REQUIRED` lead status is derived for open quotations whose `follow_up_at` is due. Follow-up sorting prioritizes those rows.

### Legacy Buyer Quotations API

The unrouted legacy `AdminBuyerQuotationsPage` API contract remains supported for compatibility.

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/buyer-quotations` | Returns mapped quotations and status counts for `ALL`, `NEW`, `RESPONDED`, `ACCEPTED`, and `DECLINED`; expired quotations are counted/filtered with declined. |
| POST | `/admin/buyer-quotations/:id/approve` | Requires or validates an active supplier when assigning an unassigned request, validates unit price, lead time, availability, optional delivery/date/message, prepares non-draft pricing, marks the quotation sent, notifies buyer/supplier, and logs activity. |
| POST | `/admin/buyer-quotations/:id/reject` | Requires a reason of at least five characters, declines the quote, closes related inquiries on a best-effort basis, notifies buyer/supplier, and logs activity. |

### Supplier Quotations

**Added to:** `src/services/quotations.service.ts`

| Method | Endpoint | Behavior |
|---|---|---|
| GET | `/admin/supplier-quotations` | Returns submitted products with `PENDING`, `APPROVED`, `REJECTED`, and `ALL` counts. Only products with a `submitted_at` value are included, preventing admin-created approved catalogue products from entering the submission queue. |

Existing supplier quotation detail (`GET /admin/supplier-quotations/:id`) and decision (`POST /admin/supplier-quotations/:id/decision`) routes continue to use the existing protected product review workflow.

## 3. API Dispatcher Wiring

`src/utils/api.ts` now routes all administrator page calls to their services:

- Admin categories
- Admin buyers
- Admin orders
- Admin lead users
- Admin quotation leads and all send/pricing actions
- Legacy buyer quotations
- Supplier quotations list/detail/decision

Unmatched routes still return the explicit HTTP 501 fallback. No fake-success fallback was added.

## 4. Security and Validation Summary

- Every new admin service operation authorizes with `requireRole("ADMIN")`.
- Admin account mutations constrain records by both ID and role where applicable.
- Quotation-specific updates only affect existing quotation/item records and use IDs selected from the database rather than client-supplied foreign keys.
- Pricing totals are recalculated server-side; client-provided totals are not trusted.
- Invalid IDs return 404; invalid states return 422; invalid fields return structured validation errors.
- Notifications and activity logging use existing admin RLS insert policies and are best-effort so logging failures do not hide successful primary actions.
- Notification links point to active application routes (`/account/quotations` and `/dashboard/quotations`).

## 5. Verification Performed

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run build` | Passed |
| Static catalogue count | 2,707 products |

## 6. Not Verified Live

The following require an authenticated Supabase admin session or deployed environment and were not executed in this phase:

- End-to-end admin login and browser testing of every admin page.
- Live RLS enforcement checks for each new admin mutation.
- Live notification and activity-log insertion under the deployed admin policies.
- Supabase RPC responses for order status/payment updates and buyer account deletion.
- Multi-account security testing with real buyer/supplier/admin sessions.
- Live pagination and query performance against production-sized tables.

Before production sign-off, test each report section above against a disposable Supabase environment using separate buyer, supplier, and administrator accounts.
