# RANI Logistics — development status

## Latest follow-up: migrations and admin rendering

The owner reports migrations 004–009 applied successfully, proceeding without a database backup at their explicit request. Nine subsequent live read-only checks confirmed the new RPCs exist and deny anonymous execution, and return records/internal product creation fields deny anonymous reads. This supersedes the earlier pending-migration statements below; it does not verify authenticated mutations.

An authenticated development-session admin page showed a Next.js Date.now prerender error. Added await connection() before creating the server Supabase client so authentication runs at request time within the existing Suspense boundaries. The signed-in Chrome admin page was refreshed and the error overlay/red issue badge disappeared. Production build including TypeScript passed. No business records were changed for this fix.


## Continuation verification — 10 December 2026

**Not ready for launch.** See [READINESS.md](READINESS.md) for the current feature/test matrix, migration dependencies, accounting assumptions, and secure setup steps. This section supersedes the historical audit below.

Latest local suite: **20 passed, 0 failed**. Production build including TypeScript passed. Lint: **0 errors, 11 warnings**. Runtime verification: **30 passed, 0 failed**, including read-only live Supabase checks. Selected mobile/public browser checks passed; authenticated administrator and real payment sandbox workflows remain unverified.

Added physical returns/COGS adjustments, supplied domestic wholesale accounting with receipts and completed-refund recording, cash-ledger reporting, retry-safe expense/product creation, payment/request guards, notification queue foundations, and public UI fixes. Migrations **004–009 are local-tested but not applied live**. The changed administrator UI requires these migrations before use. No customer notifications, deployment, live payments or live business-record changes occurred.

Rollback: `.rollback/before-continuation-20261210-205203.zip`; original archive preserved. Server/payment secrets remain missing. Owner confirmed no approved email provider. Browser access is now available; initial network failures were resolved through granted network permission.


## Current readiness — 10 December 2026

This section supersedes the earlier audit snapshots below. **Not ready for launch.**

### Latest verification pass

Executed after the owner applied migrations 002 and 003:

| Check | Result | Scope / limitation |
| --- | --- | --- |
| Automated tests | 15 passed, 0 failed | Form/product validation, simulated cart storage, signatures, finance and local PostgreSQL integration |
| Runtime checks | 29 passed, 0 failed | Local production HTTP server plus read-only live Supabase checks |
| Production build / TypeScript | Passed | All current app routes compile |
| Lint | 0 errors, 11 warnings | Image optimization and retained unused legacy symbols |
| Public pages | 8 routes returned 200 | HTTP responses, not visual interaction tests |
| Admin protection | Both admin routes redirected to login | Successful login/logout and session refresh not tested with real credentials |
| Product browsing / details | Live public query and detail response passed | One active product currently available; interactive search/filter UI unverified |
| Product images | Local logo and all 17 local product images responded; one configured Supabase image responded | No real upload/replace test |
| Private records | Anonymous reads denied for quotation, order, line-item, payment, notification, expense and settings tables | Live anonymous role only; other roles tested in local PostgreSQL fixture |
| Product cost privacy | Live public cost SELECT denied | Administrator cost RPC denied to anonymous users |
| Quote submission | Invalid-input rejection passed this run | Successful save/retry previously verified; no new quotation rows created this run |
| Cart | Add/combine/update/remove and malformed storage tests passed | Simulated storage, not browser UI |
| Inventory / order totals | Local database tests passed | Includes injected client price rejection, MOQ/stock rejection, historical prices and expiry/cancellation |
| Payments / refunds | Local signature, replay, refund and late-payment tests passed | No provider sandbox credentials, so no actual Razorpay transaction or authenticated webhook delivery tested |
| Fail-closed checkout | 503 with clear configuration error | No order created with missing payment credentials |
| Finance | Summary, refund allocation, India-date grouping and product-profit tests passed | Wholesale and returned-goods workflows remain incomplete |
| Notifications | Template and local event creation tests passed | Delivery disabled; no approved provider adapter |
| Mobile / visual / accessibility | Not run | Computer-use access to Chrome was denied; no usable browser session for these checks |
| Multi-connection races | Not run | PGlite verifies transaction behavior but is not a concurrent production Postgres load test |

Run local/database tests with `npm test`. To repeat HTTP/live read-only checks,
start `npm run start -- --hostname 127.0.0.1 --port 3101`, then run
`node --env-file=.env.local scripts/verify-runtime.mjs`. The latter writes
`test-results/runtime.json`; it does not create live records. The temporary local
test server was stopped after verification. Nothing was deployed or publicly exposed.

Only public Supabase configuration is present in `.env.local`. Missing:
`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and
`RAZORPAY_WEBHOOK_SECRET`. Enter secrets locally, never in chat. Missing credentials
and the unapproved browser session prevent complete authenticated end-to-end testing.

### Implemented and checked locally

- Supabase SSR sessions, validated server administrator checks, refresh proxy and logout.
  Authorization uses the existing policy administrator, never user-editable profile fields.
- Public quotations with database validation/idempotency and administrator retrieval,
  status/internal-note/contact-detail edits, full-history date/status/search/category filters and pagination.
- Products with SKU, cost, stock, configurable sales methods, domestic/export MOQ,
  multiple images, active/archive controls and protected costs. New defaults are quotation-only.
- Catalogue, product details, cart, India address checkout, server totals, immutable
  order-line prices/costs, atomic inventory reservation and order confirmation.
- Razorpay **test-only** order creation, signature verification, captured-payment lookup,
  webhook handling, replay-safe payment/refund records and status reconciliation.
- Administrator shipping statuses and cancellation of unpaid reservations. Reservations
  older than 30 minutes are released on the next checkout request. Late captured payments
  for cancelled orders enter `payment_review`; never automatically fulfil those orders.
- Finance management summaries, daily/monthly/product-profit reports, expense/purchase entry and CSV export. Cash, unpaid
  receivables, refunds, taxes and procurement costs are separated. Refund allocations
  are proportional; returned inventory/COGS reversal needs an accounting workflow.
- Notification events, templates and provider interface; all delivery stays disabled.
  No active email adapter or paid messaging service is configured.

### Live verification

Migration 001 is live. One labelled test quotation was saved and its retry returned
the same reference. Anonymous quotation reads returned permission denied (42501).
Test reference: `RANI-Q-8A05CF7F-9620-4CD9-935F-8832FC8FA4C4`.
Name: `AUTOMATED TEST - DO NOT PROCESS`. No customer message or payment was sent.

### Configuration required

1. Migrations 002 and 003 have been applied by the owner. Live public schema and
   restrictive access checks passed. Both migrations also pass repeat-application
   tests in the local PostgreSQL fixture. No need to run them again for this test pass.
2. Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` through a secure local edit.
   Never put it in browser code, chat, a public variable, or source control.
3. When an eligible business account is available, add Razorpay **test** key ID,
   key secret and webhook secret using `.env.example`. Live keys are rejected.
   Configure `payment.captured`, `payment.failed` and `refund.processed` events
   only against an approved test endpoint. No tunnel or public host has been created.
4. Sign in with the existing administrator. Review product prices, numeric MOQs,
   stock, units and sales methods. Legacy textual MOQs were preserved; new numeric
   fields default to 1 and need business review before enabling purchases.
5. In Admin → Settings, set the business-approved flat shipping and tax policy;
   then enable sandbox checkout. Checkout is disabled by default. Product prices
   are tax-exclusive under this implementation; per-product GST rules need review.
6. Verify the full authenticated workflow and payment sandbox. Configure an approved
   transactional email adapter only after approval; never represent queued/accepted
   messages as delivered. Production email delivery is not implemented or tested.

### Validation and limits

`npm test` passes 15 tests, including PostgreSQL migrations, permissions, idempotency,
stock changes, historical prices, payment/refund replay, reservation expiry and finance.
Production build passes including TypeScript. HTTP smoke checks: public routes 200;
unauthenticated `/admin` and `/admin/finance` redirect to login; unconfigured checkout
returns 503. Lint passes with image-optimization and legacy-unused-code warnings.
No browser/mobile visual verification, authenticated live session, real Storage upload,
multi-connection concurrency test or external payment sandbox test has passed yet.

### Still pending before calling the full brief complete

- Supply server/payment configuration and run live administrator and sandbox end-to-end tests.
- Transaction-date cash reports;
  the current finance summary uses order creation dates, not payment settlement dates.
- Wholesale accounting, returned-goods accounting and an approved email delivery adapter.
- Browser/mobile accessibility and responsiveness verification, image optimization,
  bot protection, data retention review and final production security review.
- Business confirmation of tax, shipping, stock and new numeric MOQ values.

### Future hosting preparation (do not deploy yet)

Use the repository root as the Next.js project, install with `npm ci`, validate with
`npm test`, `npm run lint`, and `npm run build`. Configure server secrets only in the
hosting secret store and configure Supabase Auth's final site URL/redirect allowlist
after a production hostname is approved. Use HTTPS and no shared caching of admin
or order-status responses. Keep payment credentials in test mode until explicit
launch approval. Potential charges: hosting/database/storage usage, payment-provider
transaction fees and an optional email provider. None has been activated here.

The original rollback archive remains in `.rollback/before-development.zip`.
Do not restore old public write grants as a rollback; roll back application code
and retain restrictive policies, then review migration changes deliberately.

## Audit — 10 December 2026

### Quotation integration update

The owner supplied schema and policy metadata. Both tables use generated identity
IDs. The legacy quotation `unit` column is numeric; the migration preserves it and
adds `quantity_unit` as text. The original quotation INSERT policy had no matching
INSERT grant, and there was no administrator SELECT policy.

Implemented locally:
- Public quotation form using `submit_quotation`, with validation, busy state,
  sample requests, preserved input on errors and database-returned references.
- Atomic database validation, idempotency and limits of five requests per phone
  per hour and 100 total per minute. Retries of the same key/payload return the
  original reference. Changing details creates a new attempt. Closing/reloading
  the form resets its in-memory attempt key.
- Administrator-only quotation retrieval in the existing Quotations tab.
- Product saves now set `active` alongside `available`, and product reads preserve
  stored cost and export MOQ instead of substituting zero/domestic MOQ.

**Required next action:** apply
`supabase/migrations/202612100001_quotation_submission.sql` in Supabase SQL Editor.
It is a single transaction and can be rerun. No rows or existing columns are dropped.
It removes the unrestricted public insert policy, permits submissions only through
the validated function, and grants quotation reads only to the administrator
already identified in the existing product policy. It also removes unnecessary
TRUNCATE, REFERENCES and TRIGGER privileges from client roles.

The SQL has been tested in a disposable PostgreSQL fixture using PGlite; it has
**not** been applied to or verified against the live Supabase project. Before
applying, retain a database backup and the supplied pre-change policy export.
Until applied, the form reports submission is not configured, never false success.

`npm test`: six passing tests cover form validation and actual local SQL execution,
legacy data, rerunning migrations, duplicate protection, invalid payloads, rate
limits, administrator reads and denial of anonymous/non-admin access. The production
build passes including TypeScript; lint has ten pre-existing warnings and no errors.
Browser interaction, concurrent multi-connection behavior and live Supabase tests
remain pending. Tests send no customer messages and do not access live data.

Before launch, add an approved CAPTCHA or trusted edge rate limiter: phone numbers
are unverified and the global circuit breaker can be exhausted by an attacker.
The current database limits are basic abuse protection, not bot verification.
Next stages remain pending: server-protected administrator routes, role management,
session lifecycle, persisted quotation edits, real overview metrics, commerce,
payment sandbox integration, finance and notifications. Existing overview demo
quotations remain explicitly labelled. Public product SELECT policies also require
a column-level review because row policies alone do not hide cost fields.

The audit below records the initial state; this update supersedes its quotation
schema-access blocker and corrected product-field findings.

This is the existing website; preserve its branding and components. Do not deploy,
enable live payments, or send customer notifications without the owner's approval.

| Area | Verified source status | Remaining work |
| --- | --- | --- |
| Homepage | Existing branded layout, local catalogue, search/filter, service/contact sections | Connect catalogue to authoritative product settings; browser/mobile verification |
| Products | Supabase active-product query and image rendering exist | Verify database permissions, add details, sales methods and cart |
| Quotations | Explicit preview only; no database write exists | Inspect schema, validate on server, persistence, idempotency, abuse controls, RLS and admin retrieval |
| Authentication | Supabase password login and browser session check exist | Server authorization, administrator roles, session lifecycle and RLS verification |
| Admin | Product read/write code, demo quotation UI and cost calculator exist | Verify product column mapping; real quotation/order management and persisted updates |
| Commerce | No cart, checkout, order or payment implementation found | Server totals, transactional stock, test gateway and verified webhooks |
| Finance | Local cost calculator only | Accounting records, reports, refunds and cash/receivable separation |
| Notifications | No transactional provider implementation found | Modular event/delivery tracking; test only |

### Corrections and risks

- Product reads use `active`, but the existing save payload uses `available`.
  Verify actual schema before changing write mappings. Costs currently load as zero.
- Admin access currently relies on a browser login check, with no administrator
  role check. This is not sufficient security. Database policies remain unverified.
- The homepage catalogue is hardcoded; `/products` queries Supabase separately.
- `/products copy` is a duplicate public route; preserved pending a routing decision.
- Demo quotations are labelled as demo records. They are not persisted business data.
- Quotation preview had nested labels and lacked a sample option. These are corrected;
  field names and basic input bounds prepare the form for integration.
- Two existing unescaped-apostrophe lint errors are corrected.

### Database access blocker

Only public Supabase configuration exists locally. A read-only API schema request
returned HTTP 401 (`Secret API key required`). The project reference alone does
not grant schema access. No existing table definitions or migrations were found.
Do not guess columns, create replacement tables, or loosen RLS to make a form work.

Run `scripts/inspect-supabase.sql` in the project's Supabase SQL editor and provide
the result sets. It reads metadata only, not customer records. Policy expressions
can contain identifiers; redact personal identifiers before sharing. Do not share
passwords or secret keys in chat. Database integration and permission tests are
blocked until schema/policy information and an authorized execution path exist.

### Rollback

`.rollback/before-development.zip` preserves the original app, assets, package
files, Next config, TypeScript config and AGENTS.md. It excludes environment secrets,
dependencies and build output. Stop the dev server before restoring selected files.
Extract to a separate directory first and compare; do not overwrite later work blindly.
No database changes have been made. Git was unavailable in this shell, so the archive
is the rollback method rather than a claimed commit.

## Local development

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

Validation after the initial corrections: `npm run build` passes, including
TypeScript checking. `npm run lint` passes with 11 existing warnings (unused admin
symbols, image optimization and a navigation warning). Database workflows,
browser/mobile behavior, payment processing and RLS have not been verified.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deployment

Not production ready. Deployment is explicitly prohibited until the owner approves
launch after database, authentication, commerce and accounting verification.

### Editing website content
Open /admin and choose Website Content, Sourcing Range or Categories. Edit fields, upload JPG/PNG/WebP images (up to 5 MB), hide/show sections or cards, and move cards up/down. Sourcing examples are separate from purchasable Products. Category filter renames update matching sourcing items in the draft. Removing a category does not remove its sourcing items.

Use Save Draft, then Preview saved draft, then Publish and confirm. Preview shows only the last saved draft and requires administrator access; public visitors see only the published version. Refresh the public page after publishing. If another tab changed the draft, reload the saved draft before editing again. Reload discards unsaved edits after confirmation. Uploaded images are public assets; do not upload confidential material. Deleting an item from the draft does not delete its image from Storage. A single most recent removal can be undone before leaving the editor.

Migration: supabase/migrations/202612100010_website_content.sql. Installed and verified on the existing project with owner approval. No website deployment or payment activation was performed.
