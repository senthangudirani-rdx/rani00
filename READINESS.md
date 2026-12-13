# RANI Logistics readiness report — 10 December 2026

## Latest follow-up: migrations and admin rendering

The owner reports migrations 004–009 applied successfully, proceeding without a database backup at their explicit request. Nine subsequent live read-only checks confirmed the new RPCs exist and deny anonymous execution, and return records/internal product creation fields deny anonymous reads. This supersedes the earlier pending-migration statements below; it does not verify authenticated mutations.

An authenticated development-session admin page showed a Next.js Date.now prerender error. Added await connection() before creating the server Supabase client so authentication runs at request time within the existing Suspense boundaries. The signed-in Chrome admin page was refreshed and the error overlay/red issue badge disappeared. Production build including TypeScript passed. No business records were changed for this fix.


**Not ready for production launch.** The existing project at `V:\rani` was extended in place. No deployment, live payment activation, customer notification, database reset, or live business-record mutation was performed.

## Latest verification

| Command/check | Actual result | Boundary |
| --- | --- | --- |
| `npm test` | 20 passed, 0 failed | Includes a disposable PGlite integration fixture with migrations 001–009 applied twice; not multi-connection PostgreSQL |
| `npm run build` | Passed, including TypeScript | Production compilation; not proof of authenticated workflows |
| `npm run lint` | 0 errors, 11 warnings | Nine image-optimization warnings and two retained unused legacy symbols |
| `npm run start -- --hostname 127.0.0.1 --port 3101` | Started successfully | Loopback only; temporary verification server |
| `node --env-file=.env.local scripts/verify-runtime.mjs` | 30 passed, 0 failed | HTTP checks and read-only live Supabase checks; one active product and one configured image |
| Browser/public/mobile | Selected checks passed | See exact scope below; no blanket accessibility or responsiveness certification |
| Authenticated administrator workflows | Not executed | No administrator login completed in the verification browser |
| Real Razorpay sandbox | Not executed | Test credentials and merchant account unavailable |
| Concurrent PostgreSQL connections | Not executed | No configured database connection; psql/Postgres/Docker commands were not available |

Node also emitted `MODULE_TYPELESS_PACKAGE_JSON` warnings during TypeScript module tests. No dependency upgrades were performed.

Intermediate failures were corrected: generated SQL/test syntax errors, a test fixture reusing a receipt reference after a uniqueness guard was introduced, and product creation retry permissions. The final local suite passed. The first runtime attempt failed on sandbox network restrictions and was interrupted; after network access was granted and the local server restarted, all checks passed. Earlier failures are not represented as successful runs.

## 1. Implemented and verified within the stated scope

- Preserved existing project, logo, colors, assets, original migrations and business records. Rollback archive: `.rollback/before-continuation-20261210-205203.zip`. The original `before-development.zip` remains intact. The new archive excludes `.env.local`, dependencies and build output.
- Existing public schema/access checks passed again: product costs and private commerce/quotation tables reject anonymous reads. Public catalogue/detail and local image HTTP responses passed. These checks do not prove every deployed RLS policy or authenticated role.
- Added a live catalogue to the homepage while retaining the clearly labelled illustrative sourcing range and its approved images.
- Fixed quotation fields resetting on market changes. Company details now remain entered; country is India for domestic requests and separately entered for international requests. Sample-request modals now preselect samples.
- Added modal initial focus, Tab trapping and Escape closure. Added a real Buy Now action for purchase-enabled products; the live product remains quotation-only.
- Persisted checkout attempt keys/tokens in session storage before sending an order request, so an identical retry after refresh can reuse the reservation. A fully populated purchase flow was not tested in a browser.
- Added streaming byte limits for request bodies and webhooks, generic checkout errors, private/no-store API headers, nosniff and referrer policy. A malformed order-status request was verified to return a generic non-cacheable error.
- Added local SQL tests for return quantity limits, replay rejection, resaleable stock restoration, historical COGS reversal, and damaged returns retaining cost. A refund alone never restores stock or reverses COGS.
- Added local SQL tests for supplied wholesale sales, authoritative stock/cost snapshots, agreed administrator prices, partial receipts, replay protection, full payment, completed external refunds, and over-refund rejection.
- Added finance tests separating wholesale accrual revenue, cash received and receivables; separating refund date from receipt date; and treating late payments under review as cash without sales/COGS recognition.
- Extended CSV formula-injection protection to leading whitespace/control characters.
- Added duplicate-safe expense recording and product creation. Product creation retries return the existing product and do not reset its stock. Uploaded image content is cached during retries to avoid repeatedly uploading successful files after a partial failure.
- Added local notification queue tests: disabled jobs are not claimed, a lease prevents duplicate claims, stale leases cannot finalize, accepted is distinct from delivered, and mock failures retry with the same idempotency key.

## 2. Implemented but not verified live

The following new migrations exist and pass local execution/repeat-application tests. **None was applied to the existing Supabase project in this session.** The changed administrator UI depends on these migrations; use a migration-first release. Do not deploy the new UI against the old schema.

| Migration | Purpose |
| --- | --- |
| `202612100004_returns_and_payment_guards.sql` | Physical returns, stock/COGS adjustments, null payment guards, conflicting refund replay rejection |
| `202612100005_wholesale.sql` | Supplied domestic wholesale sales, partial receipts, quotation links, guarded conversion status |
| `202612100006_notification_queue.sql` | Disabled-by-default durable queue, retry counters, leases and accepted status |
| `202612100007_validation_and_expenses.sql` | Finite numeric/SKU constraints, duplicate-safe expenses, quantity precision and nonzero retail line totals |
| `202612100008_wholesale_refunds.sql` | Recording completed external refunds on fully paid wholesale sales |
| `202612100009_product_retry_keys.sql` | Administrator-only duplicate-safe product creation without public access to internal creation data |

Pending live checks include product create/edit/archive, SKU conflicts, multi-image upload/replacement and partial failures; quotation edits/search/history; wholesale entries/receipts/refunds and returns; expense entry and finance exports; Storage permissions; successful admin login/logout, refresh/expiry and a non-admin authenticated account. No new test quotations or orders were created on the live database.

## 3. Incomplete development and operational work

- No approved email provider adapter, runnable delivery service integration, verified provider delivery callback, or production sender setup exists. Generic worker logic and database queue operations are implemented separately; they still require provider-specific wiring. All events stay disabled. No WhatsApp integration was activated.
- Phone/global quotation limits remain basic abuse protection. Verified bot protection and a trusted production edge limit remain unfinished; body limits do not replace them.
- Bank settlement import/reconciliation is not implemented. Retail cash reports use ledger recording time, which may be later than capture/refund occurrence. Wholesale receipts/refunds use the entered transaction time. These are not bank settlement reports.
- Returned goods are recorded only for shipped/delivered paid orders. Wholesale credit notes, returns against unpaid invoices, backdated sale recognition, export wholesale invoicing, and an explicit late-payment resolution workflow need a defined business process before further implementation. The new wholesale screen is for already supplied domestic goods, not future wholesale reservations.
- No approved production schedule releases abandoned reservations independently; the existing expiry function runs when checkout is used. A production scheduler must be configured and tested before launch.
- Full desktop/mobile/accessibility regression testing remains unfinished, especially authenticated admin tables/forms and purchase-enabled cart/checkout/payment flows.
- Image optimization warnings remain. The original customer-account/inquiry demonstration controls and illustrative catalogue are still labelled previews; they are not completed customer account or contact-delivery features. Optional supplier/tracking/certificate modules were preserved.

## 4. Missing resources and business decisions

| Missing resource/decision | Blocks | Secure next step |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side live order/payment reconciliation | Enter it directly in local `.env.local` using a trusted editor; never chat, browser code or source control |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Actual sandbox orders, captures, refunds and webhook delivery | When an eligible business merchant account is available, configure test credentials locally; keep the existing rejection of live keys |
| Authenticated administrator session | Live admin E2E and uploads | Sign in directly at local `/login` using the existing authorized account; do not share its password |
| Verified database backup and migration execution | New functions/columns on live Supabase | Retain a database backup/schema-policy export, then apply 004–009 in order in the existing project's SQL Editor; do not reset or reapply old tables |
| Approved transactional provider/sender | Adapter and delivery/callback testing | Owner confirmed no provider is approved; choose provider/domain first, then use sandbox recipients and locally configured secrets |
| PostgreSQL test connection | True concurrency/race tests | Supply an isolated test database connection through local secrets, not chat; never load-test business data |
| Tax/shipping/MOQ/stock approvals | Purchase readiness | Review numeric defaults and actual product units/stock. Do not enable checkout solely because a default is 1 |
| Accounting rules | Final recognition/credit-note policy | Approve the assumptions below with the business accountant before launch |

## Accounting assumptions requiring review

1. Existing retail management reporting recognizes paid sales and groups them by order creation date in India time. Supplied wholesale sales accrue when entered; partial cash remains separate. These are management accounts, not statutory accounts.
2. Revenue excludes tax and includes shipping. The current tax calculation applies a flat rate to merchandise subtotal, not shipping. This must be approved against the actual business tax policy.
3. Refund sale/tax allocation remains proportional to the original order. Goods returns independently reverse historical COGS only when marked resaleable; damaged goods retain cost. Cumulative rounding caps reversals at historical line cost.
4. Purchases are shown separately from COGS to avoid double counting. Operating expenses reduce management net profit. No assumption is made that an uncollected receivable is cash.
5. The Daily Cash Ledger covers customer receipts and refunds, not a complete bank cash-flow/settlement statement. Order-date reports reflect later adjustments in the original order cohort; they are not immutable closed-period ledgers.
6. Live product packaging text says 100 grams while its image shows 250g. Numeric MOQ is 1 pack. These existing business assets/values were not silently changed; the owner must confirm the approved specification.

## Exact browser scope

Observed in supported Chrome/in-app browser, without submitting any valid live fixture:

- Homepage navigation and rendering; live catalogue product loaded.
- Catalogue search returned an empty result for an unknown term and the matching moringa product for a valid term; category selection and detail navigation worked.
- Live product showed Request Quotation and no purchase controls, matching its sales mode.
- Company fields appeared; switching domestic/international market preserved typed company details after the fix.
- Empty quotation submission focused the required name field; no success was reported and no row was submitted.
- Empty cart displayed zero subtotal.
- At 390×844, product details, quotation form, checkout and login were inspected visually. Product/form and checkout checks found no horizontal overflow.
- Empty checkout submission focused Full Name. Country remained India.
- Opening `/admin/finance` without authentication displayed the login screen.
- Mobile homepage menu revealed navigation; quotation modal received focus and Escape closed it.

No successful administrator login, upload, checkout, payment, browser retry-after-provider-timeout, or complete screen-reader audit was executed. A desktop screenshot was clipped by the browser surface, so it does not establish complete desktop visual coverage.

## Provider documentation review

The existing test-only flow was compared with Razorpay's official guidance on [raw-body webhook signatures and duplicates](https://github.com/razorpay/markdown-docs/blob/master/webhooks/validate-test.md), [webhook ordering/retries](https://github.com/razorpay/markdown-docs/blob/master/webhooks/best-practices.md), and [processed refund events](https://github.com/razorpay/markdown-docs/blob/master/webhooks/refunds.md). Local signature/replay tests are not provider sandbox evidence. Existing server-side verification and reconciliation paths remain; live keys remain rejected.

## Deployment preparation — do not deploy

1. Retain the rollback archive and a separate verified database backup. Inspect legacy rows before validating NOT VALID product constraints; never delete or rewrite legacy business data just to satisfy them.
2. Apply migrations 004–009 in order to the existing database after review. Verify schema reload, RLS/function grants, new operations and denial for anonymous/non-admin roles. Migration 007 replaces direct expense insertion with its validated RPC; migration 009 makes new product creation use an admin RPC.
3. Configure only test secrets locally. Restart the local server after environment changes. Run `npm test`, `npm run lint`, and `npm run build`, then the production-server/runtime commands above.
4. Complete authenticated desktop/mobile workflows and real provider sandbox events, including delayed/duplicate/out-of-order events, partial/full refunds, and payment after stock release. Use clearly labelled fixtures and record cleanup/reversal decisions; do not erase business records.
5. Resolve remaining development and business decisions. Configure final Auth redirect allowlists, HTTPS, private caching, backup monitoring, reservation-expiry scheduling and provider callbacks only for an approved host. Do not create a public tunnel as an implicit launch.
6. Obtain explicit final approval before deployment/public launch, live payments, real customer notifications or purchasing services. No such action has been taken.

For code rollback, extract the archive into a separate directory and compare before restoring selected files. Do not restore old permissive database grants. After migrations, review compatibility before rolling application code back because expense/product write paths changed.

## Purchase controls follow-up
Buy Now and Add to Cart now share ProductActions on catalogue/homepage cards and product details. Added cumulative cart stock checks and preserved server-side validation. Owner confirmed 20 packs; using the signed-in admin UI, saved the existing Moringa product with stock 20 and sales method both, preserving price INR149 and packaging text 100 grams pouch. Public UI confirmed the saved values. Packaging image still says 250g and requires owner correction. Browser checks verified adding one pack (INR149 subtotal), Buy Now navigation to sandbox checkout, and removal of the two test cart units. No order/payment was submitted. Targeted lint, all 20 tests, and production build passed. Live payments remain disabled.

## Website content editor — migration 010
Added Website Content, Sourcing Range and editable Categories admin sections. Homepage banner/text/images, About, services, trading steps, contact information and footer are editable; section visibility and collection ordering are configurable. Purchasable products remain separate. Existing homepage arrays were migrated into default content, including all 17 sourcing examples and 4 categories. Contact and services pages consume the same published content; the catalogue/detail/cart brand uses the shared content provider.

Migration 010 was explicitly approved by the owner. Supabase SQL Editor showed Success, and the authenticated admin editor subsequently loaded the seeded records. Published content is publicly readable; draft content and save/publish RPCs require the existing administrator. Saving uses revision checks; publishing reads a locked saved revision and excludes hidden collection rows. The public UI loads published content on page load; refresh after publishing. Existing static defaults are the fallback if published content cannot be loaded.

Verification: 21 local tests passed, including disposable PostgreSQL checks for anonymous/non-admin denial, private draft saves, publishing, hide/add/reorder, malformed payload rejection, stale revisions, and repeat migration preservation. Signed-in browser checks saved a temporary topbar draft (revision 1), opened its protected preview, then restored the original text and saved revision 2. A temporary sourcing form item was added and removed without saving. Public content remains published revision 0; no test content was published. The saved draft at revision 2 contains the original content. Anonymous preview navigation redirected to login. Public sourcing detail modal retained correct product-specific information.

Image upload/replacement controls use the existing products-image bucket with JPEG/PNG/WebP and 5 MB limits; no live upload was performed during this change. Uploaded images are public assets even before draft publication, so do not upload private documents. Replaced/removed images remain in storage. No payment, notification, order or product inventory settings were changed by this editor work.
