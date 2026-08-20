# Akilen Cracker — Order Pipeline Design

**Date:** 2026-08-20
**Status:** Approved for implementation
**Scope:** Customer details form, auto-download fix, Firestore persistence,
`wa.me` order hand-off, admin panel.

---

## 1. Current state

Plain static site. No build tool, no `package.json`, no bundler. Every script is
a global `<script src>` tag; there is no `import`/`export` anywhere in `js/`.

| File | Role |
| --- | --- |
| `index.html`, `js/app.js` | Catalog, filters, cart UI |
| `js/products.js` | 126 products, `const products = [...]` |
| `js/cart.js` | localStorage cart, 80% discount maths |
| `pages/billing.html`, `js/billing.js` | Invoice render |
| `js/pdf.js` | jsPDF + html2canvas invoice PDF |
| `js/whatsapp.js` | Fake 5-step modal, then `wa.me` hand-off |

Orders are not persisted anywhere.

## 2. Defects found during design

### 2.1 Unrequested PDF download (spec item 2)

Not in a lifecycle hook, contrary to the original diagnosis. `js/whatsapp.js:55`
calls `window.generateAndDownloadPDF()` from inside the **"SEND BILL TO OWNER"**
click handler, disguised as progress step 2 ("Invoice ready"). `js/whatsapp.js:71`
then alerts the customer to attach the file they never asked for.

A correct manual handler already exists at `js/pdf.js:90-104`, bound to the
"Download Bill PDF" button. **The fix is to delete the call at line 55**, which
happens naturally when the fake-progress modal is replaced.

### 2.2 Invoice numbers collide

`js/billing.js:15-25` reads a counter from `localStorage`, defaulting to `1250`.
Every first-time visitor is issued `AK-2026-001250`. The counter also increments
on render, so refreshing the page burns numbers. Unusable as a document key.

### 2.3 Prices are client-side only

`calculateProductDiscount` (`js/cart.js:84`) and the catalog live in the browser.
A function that trusts a POSTed total lets anyone order at any price.

### 2.4 `tamilName` renders as "undefined"

`tamilName` exists on **zero** of the 126 products. `js/app.js:55,253` guards it;
`js/billing.js:74` and `js/pdf.js:31` interpolate it raw, so every invoice row and
every PDF line prints the literal string `undefined`. Fixed with the same guard
`app.js` already uses.

### 2.5 Popup blocking will break the new-tab requirement

Saving to Firestore before opening `wa.me` means an `await` precedes
`window.open()`, which discards user activation and returns `null`. The existing
code already hit this — see the comment at `js/whatsapp.js:76`.

**Resolution:** claim the tab synchronously inside the click, redirect it after
the save resolves, and render a visible fallback link when `window.open` returns
`null` (iOS Safari can refuse regardless).

## 3. Decisions

| Decision | Rationale |
| --- | --- |
| Firestore | Chosen by the owner. Nested `items` array fits an invoice. |
| No frontend build step | Site is deliberately framework-free. `VITE_*` cannot work. |
| Runtime config endpoint | `GET /api/public-config` serves web config + owner number from Netlify env vars. Keeps config out of code without a bundler. |
| Firebase SDK from CDN | ESM import from `gstatic.com`, no bundler required. |
| Firebase Auth for admin | Client SDK needs an identity to satisfy read rules anyway. Supersedes the earlier shared-password/cookie plan. |
| Delivery/Pickup toggle | Address required only for Delivery. |
| `firebase-admin` npm dep | Functions get a `package.json`; frontend stays build-free. |
| Catalog shared via `module.exports` | One price list, no drift between client and server. |

### Non-secrets, stated plainly

The Firebase **web API key is a public identifier, not a credential** — security
comes from Firestore rules and Auth. The **owner's WhatsApp number is already
printed publicly** in `index.html:43-47` and `pages/billing.html:28`, and must
reach the browser to build the `wa.me` link. Both live in env vars for
*changeability*, not secrecy. Only `FIREBASE_SERVICE_ACCOUNT` is genuinely secret.

## 4. Firestore data model

```text
orders/{orderId}
  invoiceNo    string     "AK-20260820-0001"  unique, server-issued
  createdAt    Timestamp  serverTimestamp()
  clientRef    string     uuid, idempotency guard against double-submit
  customer {
    name         string   required
    phone        string   required, 10-digit Indian mobile
    fulfillment  string   "delivery" | "pickup"
    address      string   required when fulfillment == "delivery"
  }
  items [ {
    productId, name, unit, quantity,
    originalRate, discountPercent, finalRate, lineTotal
  } ]
  totals {
    originalTotal, discountAmount, discountPercent, finalTotal, totalItems
  }
  status       string     "pending"|"sent"|"confirmed"|"delivered"|"cancelled"
  whatsapp {
    status       string   "not_opened" | "link_opened"
    linkOpenedAt Timestamp | null
    openCount    number
  }

counters/{invoice-YYYYMMDD}   { seq: number }
admins/{uid}                  { role: "owner" }
```

**`items` snapshots name and rate at order time.** It is not a live reference to
the catalog — repricing next season must not rewrite last season's invoices.

**`status` retains `sent`** because the spec lists it, but nothing sets it
automatically; `whatsapp.status` is what the admin panel displays. Keeping the
two separate stops a re-open from clobbering a `delivered` order.

**Invoice numbers** come from a `runTransaction` on `counters/invoice-YYYYMMDD`,
which is atomic under concurrent checkout.

## 5. Security rules intent (`firestore.rules`)

- `orders`: **all client writes denied**, unconditionally. Writes only via Admin SDK.
- `orders`: reads allowed only when the request is authenticated *and* a matching
  document exists under `admins/{uid}`.
- `counters`, `admins`: no client access at all.
- Default deny for every other path.

Customer name, phone and address are therefore readable only by an authenticated
admin. No public route returns them — `create-order` echoes back only
`invoiceNo`, `orderId` and totals.

## 6. File structure

```text
package.json               NEW  functions only (firebase-admin)
netlify.toml               NEW  /api/* -> /.netlify/functions/:splat
.gitignore                 NEW  .env, node_modules, serviceAccount*.json
.env.example               NEW
firestore.rules            NEW
firebase.json              NEW  enables `firebase deploy --only firestore:rules`

netlify/functions/
  _lib/firebaseAdmin.js    Admin SDK singleton from JSON.parse(FIREBASE_SERVICE_ACCOUNT)
  _lib/pricing.js          server-side recompute from the shared catalog
  _lib/invoice.js          transactional AK-YYYYMMDD-####
  _lib/message.js          wa.me text builder, length-guarded
  _lib/validate.js         name / phone / address validation
  _lib/http.js             json responses, method guards
  create-order.js          POST  public
  public-config.js         GET   web config + owner number
  whatsapp-opened.js       POST  mark link_opened (orderId + clientRef)
  admin-order-status.js    POST  verifyIdToken -> confirmed/delivered

admin/index.html           NEW  login + dashboard + detail view
css/admin.css              NEW  reuses existing :root tokens
js/admin.js                NEW  Firebase Auth + read-only client SDK queries
js/firebase.js             NEW  client init, config fetched at runtime

js/checkout.js             NEW  validate -> save -> popup-safe tab open
js/whatsapp.js             REWRITTEN  message builder + safe opener
js/billing.js              MOD  form, server invoice no, tamilName guard
js/pdf.js                  MOD  tamilName guard, customer details block
pages/billing.html         MOD  form; replaces 5-step fake progress modal
js/products.js             +1 line module.exports
```

Files in `_lib/` are not routable as Netlify endpoints.

**Untouched:** `index.html`, `js/app.js`, `js/cart.js`, `js/categories.js`, all
product data, all pricing/discount logic, `css/style.css`, `css/responsive.css`.

## 7. API contracts

### `GET /api/public-config`

```json
{ "firebase": { "apiKey": "...", "authDomain": "...", "projectId": "...",
                "storageBucket": "...", "messagingSenderId": "...", "appId": "..." },
  "ownerWhatsApp": "919345557536" }
```

### `POST /api/create-order`

Request:

```json
{ "clientRef": "uuid",
  "customer": { "name": "...", "phone": "9345557536",
                "fulfillment": "delivery", "address": "..." },
  "items": [ { "productId": 1, "quantity": 2 } ],
  "clientTotal": 1234.56 }
```

Response `201`:

```json
{ "orderId": "...", "invoiceNo": "AK-20260820-0001",
  "createdAt": "2026-08-20T...",
  "totals": { "originalTotal": 6172.80, "discountAmount": 4938.24,
              "discountPercent": 80, "finalTotal": 1234.56, "totalItems": 7 },
  "items": [ { "productId": 1, "name": "3\" Kur uvi", "unit": "1 Pkd",
               "quantity": 2, "originalRate": 55, "discountPercent": 80,
               "finalRate": 11, "lineTotal": 22 } ] }
```

The response deliberately omits the `customer` block. Nothing containing personal
data is ever returned by a public route.

Server recomputes every rupee from the shared catalog. `clientTotal` is a
cross-check only; a mismatch beyond one paisa returns `422`. Replaying a known
`clientRef` returns the existing order with `200`, never a duplicate.

### `POST /api/whatsapp-opened`

`{ orderId, clientRef }` sets `whatsapp.status = "link_opened"`, stamps
`linkOpenedAt`, and increments `openCount`. `clientRef` must match the stored
value, so only the customer who just created the order can flip it.

### `POST /api/admin-order-status`

Bearer Firebase ID token. `{ orderId, status }` verifies the token, confirms
`admins/{uid}` exists, then writes via the Admin SDK.

## 8. Checkout flow

1. Customer fills name, phone, fulfillment, address on `pages/billing.html`.
2. Click "Place Order" triggers client-side validation; invalid fields block submit.
3. **Synchronously** call `window.open('', '_blank')` to claim the tab.
4. `POST /api/create-order`. Must succeed before anything else.
5. On success, build the message and redirect the claimed tab to the `wa.me` URL.
   If the tab is `null`, render a visible fallback link instead.
6. Fire-and-forget `POST /api/whatsapp-opened`.
7. Replace the invoice actions with a confirmation panel showing the invoice
   number and "WhatsApp opened — please press Send to notify the shop."
8. Clear the cart only after step 4 succeeds.

## 9. WhatsApp message format

Encoding inflates the payload badly: the rupee sign becomes `%E2%82%B9` (9
characters), and every newline becomes `%0A`. The builder therefore writes `Rs.`
rather than the rupee sign, and one compact line per item. If the encoded URL
exceeds roughly 3,500 characters it falls back to a summary plus
`+N more items — see invoice AK-...`, because WhatsApp silently truncates long
prefilled text.

The message contains: invoice number, date, customer name, phone, fulfillment,
address, each line item (product, qty, rate, discount, line total), original
total, discount amount, and final payable amount.

## 10. Error handling

| Failure | Behaviour |
| --- | --- |
| Validation fails | Inline field errors, no request sent |
| Firestore write fails | `5xx`; cart preserved; no invoice burned; retry offered |
| `clientTotal` mismatch | `422`; server price always wins |
| Double-click / retry | `clientRef` returns the existing order, no duplicate |
| `window.open` blocked | Order still saved; visible "Open WhatsApp" fallback link |
| `whatsapp-opened` fails | Silent; the order is already safe, status stays `not_opened` |
| Config endpoint fails | Billing page shows an error rather than a broken checkout |

The ordering guarantee from the spec — the order record must exist even if the
customer never presses Send — is enforced structurally: the message is not built
until `create-order` has returned an invoice number.

## 11. Admin panel

Route `/admin`. The HTML shell is public and contains no data; every byte of
order data arrives through authenticated Firestore reads.

- Firebase Auth email/password login for a single owner account.
- Order list, newest first: invoice number, date, customer name, phone, final
  amount, status, WhatsApp status.
- Detail view: full customer block and every line item.
- Filters: date range, invoice number, customer name, customer phone.
- "Re-open WhatsApp link" button rebuilding the same prefilled `wa.me` URL.
- Status controls for `confirmed` / `delivered`, written via the Admin SDK.

The panel labels `link_opened` as "WhatsApp opened — not confirmed sent", since a
plain `wa.me` link has no delivery callback.

### 11.1 Query strategy (Firestore limitation)

Firestore has **no substring search**. `where("customer.name", "==", x)` matches
only exact strings; the best native approximation is a prefix range query
(`>= x` and `< x + ""`). Compound queries mixing a date range with an
equality filter also require a manually created composite index.

Given the expected volume — a seasonal cracker shop, on the order of hundreds of
orders per season, not millions — the panel instead does a **server-side date
range query, then filters in the browser**. One indexed `orderBy("createdAt",
"desc")` query with a limit, then substring matching on invoice number, name and
phone client-side. This gives genuine "search as you type" behaviour across all
three fields with no composite indexes to maintain.

If order volume ever outgrows this, the migration path is a denormalised
lowercase `searchTokens` array on each order plus `array-contains` queries. Not
built now — it would be speculative complexity at this scale.

## 12. Environment variables

```text
FIREBASE_API_KEY=              # public identifier, not a secret
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
FIREBASE_SERVICE_ACCOUNT=      # SECRET. Whole service-account JSON on one line.
OWNER_WHATSAPP_NUMBER=919345557536
```

## 13. Testing

Node 18's built-in `node:test` (zero extra dependencies) covers the pure logic
where bugs cost money: price recomputation against the real catalog, invoice
number formatting, phone and address validation, `clientTotal` mismatch
rejection, and the message builder's length guard and truncation.

Firestore transactions and the browser flow get a written manual QA checklist
rather than an emulator or headless-browser rig.

## 14. Out of scope

WhatsApp Business Cloud API, PDF attachment to WhatsApp, payment collection,
inventory tracking, customer accounts, order editing after submission, catalog
changes, redesign.
