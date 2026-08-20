# Akilen Cracker Order Pipeline — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist every order to Firestore, collect customer details at checkout, hand the full order to the owner via a prefilled `wa.me` link, and give the owner an authenticated admin panel — without adding a frontend build step.

**Architecture:** The static site stays global-script vanilla JS. A small set of Netlify Functions (CommonJS, Node 18) owns all Firestore writes through the Firebase Admin SDK. The browser gets its non-secret Firebase config at runtime from `GET /api/public-config`. The admin panel is the one ESM page, importing the Firebase JS SDK from Google's CDN and doing read-only queries gated by Firestore rules.

**Tech Stack:** Vanilla HTML/CSS/JS (no bundler) · Netlify Functions · Firebase Admin SDK (server writes) · Firebase JS SDK v10 via CDN (admin reads + auth) · Firestore · `node:test` for unit tests.

**Spec:** `docs/superpowers/specs/2026-08-20-order-pipeline-design.md`

## Global Constraints

- **Do not modify:** `index.html`, `js/app.js`, `js/cart.js`, `js/categories.js`, the product data in `js/products.js`, `css/style.css`, `css/responsive.css`.
- **No frontend build step.** Browser files stay plain `<script src>` globals. The only exception is `admin/index.html`, which uses `<script type="module">` with CDN imports.
- **`firebase-admin` is the only npm dependency.** It is used exclusively inside `netlify/functions/`.
- **Discount is 80%**, matching `js/cart.js:84`. Never re-derive or "improve" it.
- **Invoice format:** `AK-YYYYMMDD-####` (seq zero-padded to 4).
- **WhatsApp text uses `Rs.`, never the rupee sign** — it encodes to 9 characters and blows the URL budget.
- **Env var names, verbatim:** `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `FIREBASE_SERVICE_ACCOUNT`, `OWNER_WHATSAPP_NUMBER`.
- **No PII in public responses.** `create-order` returns invoice number, items and totals only.
- **Tests run with:** `node --test`

### Deviation from spec §6

`netlify/functions/_lib/message.js` is **not built**. No server code ever composes a WhatsApp message once the Cloud API is out of scope. The builder lives in `js/whatsapp.js` and is shared by the checkout page and the admin panel, both of which already hold the customer block.

---

## File Structure

| File | Responsibility |
| --- | --- |
| `netlify.toml` | Publish dir, functions dir, `/api/*` redirect, esbuild config |
| `package.json` | `firebase-admin` dep; `test` script |
| `.gitignore` | `.env`, `node_modules`, `serviceAccount*.json` |
| `.env.example` | Every env var with placeholder |
| `firestore.rules` | Deny client writes; admin-only reads |
| `firebase.json` | Points the Firebase CLI at the rules file |
| `netlify/functions/_lib/pricing.js` | Recompute money from the shared catalog |
| `netlify/functions/_lib/validate.js` | Customer field validation + phone normalisation |
| `netlify/functions/_lib/invoice.js` | Invoice formatting + transactional counter |
| `netlify/functions/_lib/firebaseAdmin.js` | Admin SDK singleton |
| `netlify/functions/_lib/http.js` | JSON responses, method guard, body parsing |
| `netlify/functions/public-config.js` | Serves web config + owner number |
| `netlify/functions/create-order.js` | Validate → price → save |
| `netlify/functions/whatsapp-opened.js` | Mark `link_opened` |
| `netlify/functions/admin-order-status.js` | Token-verified status write |
| `js/whatsapp.js` | Message builder + popup-safe opener (shared, dual-export) |
| `js/checkout.js` | Form validation → save → open tab |
| `js/billing.js` | Invoice render (modified: form, server invoice no, guard) |
| `js/pdf.js` | PDF (modified: guard, customer block) |
| `pages/billing.html` | Checkout form; fake-progress modal removed |
| `admin/index.html` | Login + dashboard + detail |
| `js/admin.js` | Firebase Auth + read-only queries |
| `css/admin.css` | Admin styling on existing tokens |
| `tests/*.test.js` | Unit tests for the four pure modules |

---

## Task 1: Scaffolding, config files, and the shared catalog

**Files:**
- Create: `netlify.toml`, `package.json`, `.gitignore`, `.env.example`, `firestore.rules`, `firebase.json`
- Modify: `js/products.js` (append one line only — data untouched)
- Test: `tests/catalog.test.js`

**Interfaces:**
- Consumes: nothing
- Produces: `require('../js/products.js')` → `{ products: Array<{id:number, serialNo:number, categoryId:string, categoryName:string, name:string, unit:string, originalPrice:number, image:string}> }`

- [ ] **Step 1: Write the failing test**

```js
// tests/catalog.test.js
const test = require('node:test');
const assert = require('node:assert');
const { products } = require('../js/products.js');

test('catalog is shared with the server', () => {
  assert.ok(Array.isArray(products));
  assert.strictEqual(products.length, 126);
});

test('every product has the fields pricing depends on', () => {
  for (const p of products) {
    assert.strictEqual(typeof p.id, 'number', `id on ${p.name}`);
    assert.strictEqual(typeof p.originalPrice, 'number', `price on ${p.name}`);
    assert.ok(p.originalPrice > 0, `positive price on ${p.name}`);
    assert.strictEqual(typeof p.name, 'string');
  }
});

test('product ids are unique', () => {
  const ids = new Set(products.map((p) => p.id));
  assert.strictEqual(ids.size, products.length);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/catalog.test.js`
Expected: FAIL — `products` is undefined, because `js/products.js` exports nothing.

- [ ] **Step 3: Append the dual-export line to `js/products.js`**

Append at end of file. The browser ignores it; Node picks it up. Do not touch the product data.

```js

// Shared with Netlify Functions so client and server price from one catalog.
// The browser has no `module`, so this is a no-op there.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { products };
}
```

- [ ] **Step 4: Run the test again**

Run: `node --test tests/catalog.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Create `package.json`**

```json
{
  "name": "akilen-cracker",
  "version": "1.0.0",
  "private": true,
  "description": "Akilen Cracker storefront and order pipeline",
  "scripts": {
    "test": "node --test"
  },
  "dependencies": {
    "firebase-admin": "^14.3.0"
  }
}
```

- [ ] **Step 6: Create `netlify.toml`**

`external_node_modules` matters: `firebase-admin` uses dynamic requires that esbuild cannot statically bundle, and omitting it produces a function that deploys cleanly then fails at runtime.

```toml
[build]
  publish = "."
  functions = "netlify/functions"

[functions]
  node_bundler = "esbuild"
  external_node_modules = ["firebase-admin"]

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200
```

- [ ] **Step 7: Create `.gitignore`**

```gitignore
node_modules/
.env
.env.local
serviceAccount*.json
*-firebase-adminsdk-*.json
.netlify/
.DS_Store
```

- [ ] **Step 8: Create `.env.example`**

```bash
# --- Firebase web config (PUBLIC identifiers, not secrets) ---
# Firebase console > Project settings > General > Your apps > Web app > SDK setup
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=

# --- SECRET. Never commit. ---
# Firebase console > Project settings > Service accounts > Generate new private key
# Paste the ENTIRE downloaded JSON on ONE line.
FIREBASE_SERVICE_ACCOUNT=

# --- Owner's WhatsApp number, country code, no + or spaces ---
OWNER_WHATSAPP_NUMBER=919345557536
```

- [ ] **Step 9: Create `firestore.rules`**

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }

    // Orders hold customer PII. Admin reads only; all client writes denied.
    // Writes happen exclusively through the Admin SDK in Netlify Functions,
    // which bypasses these rules entirely.
    match /orders/{orderId} {
      allow read: if isAdmin();
      allow create, update, delete: if false;
    }

    // Invoice counters: server-only.
    match /counters/{counterId} {
      allow read, write: if false;
    }

    // Admin roster. Readable by an admin so the panel can confirm its own
    // role; never writable from a client.
    match /admins/{uid} {
      allow read: if isAdmin();
      allow write: if false;
    }

    // Default deny.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

- [ ] **Step 10: Create `firebase.json`**

```json
{
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

- [ ] **Step 11: Verify the whole suite runs**

Run: `npm test`
Expected: PASS, 3 tests.

- [ ] **Step 12: Commit**

```bash
git add netlify.toml package.json .gitignore .env.example firestore.rules firebase.json js/products.js tests/catalog.test.js
git commit -m "chore: add Netlify/Firebase scaffolding and share catalog with functions"
```

---

## Task 2: Server-side pricing

Money is never trusted from the browser. This module is the only place order totals are computed server-side.

**Files:**
- Create: `netlify/functions/_lib/pricing.js`
- Test: `tests/pricing.test.js`

**Interfaces:**
- Consumes: `require('../../../js/products.js')` → `{ products }`
- Produces:
  - `DISCOUNT_PERCENT: number` (80)
  - `priceOrder(rawItems: Array<{productId:number, quantity:number}>)` →
    `{ items: Array<{productId, name, unit, quantity, originalRate, discountPercent, finalRate, lineTotal}>, totals: {originalTotal, discountAmount, discountPercent, finalTotal, totalItems} }`
  - Throws `Error` with `.code` set to `EMPTY_CART`, `UNKNOWN_PRODUCT`, or `BAD_QUANTITY`.
  - All money values rounded to 2 decimals.

- [ ] **Step 1: Write the failing test**

```js
// tests/pricing.test.js
const test = require('node:test');
const assert = require('node:assert');
const { priceOrder, DISCOUNT_PERCENT } = require('../netlify/functions/_lib/pricing.js');

test('discount matches the storefront', () => {
  assert.strictEqual(DISCOUNT_PERCENT, 80);
});

test('prices a single line from the real catalog', () => {
  // product 1 = 3" Kur uvi, originalPrice 55
  const { items, totals } = priceOrder([{ productId: 1, quantity: 2 }]);
  assert.strictEqual(items.length, 1);
  assert.strictEqual(items[0].originalRate, 55);
  assert.strictEqual(items[0].finalRate, 11);      // 55 - 80%
  assert.strictEqual(items[0].lineTotal, 22);
  assert.strictEqual(items[0].name, '3" Kur uvi');
  assert.strictEqual(totals.originalTotal, 110);
  assert.strictEqual(totals.discountAmount, 88);
  assert.strictEqual(totals.finalTotal, 22);
  assert.strictEqual(totals.totalItems, 2);
});

test('sums multiple lines', () => {
  const { totals } = priceOrder([
    { productId: 1, quantity: 1 },   // 55
    { productId: 3, quantity: 2 }    // 100 x2 = 200
  ]);
  assert.strictEqual(totals.originalTotal, 255);
  assert.strictEqual(totals.finalTotal, 51);
  assert.strictEqual(totals.totalItems, 3);
});

test('ignores any price sent by the client', () => {
  const { totals } = priceOrder([
    { productId: 1, quantity: 1, originalPrice: 1, finalRate: 0.01, lineTotal: 0.01 }
  ]);
  assert.strictEqual(totals.finalTotal, 11);
});

test('rejects an empty cart', () => {
  assert.throws(() => priceOrder([]), (e) => e.code === 'EMPTY_CART');
});

test('rejects an unknown product', () => {
  assert.throws(() => priceOrder([{ productId: 99999, quantity: 1 }]),
    (e) => e.code === 'UNKNOWN_PRODUCT');
});

test('rejects bad quantities', () => {
  for (const q of [0, -1, 2.5, '3', null, undefined, NaN]) {
    assert.throws(() => priceOrder([{ productId: 1, quantity: q }]),
      (e) => e.code === 'BAD_QUANTITY', `quantity ${q} must be rejected`);
  }
});

test('collapses duplicate product lines', () => {
  const { items, totals } = priceOrder([
    { productId: 1, quantity: 1 },
    { productId: 1, quantity: 2 }
  ]);
  assert.strictEqual(items.length, 1);
  assert.strictEqual(items[0].quantity, 3);
  assert.strictEqual(totals.totalItems, 3);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/pricing.test.js`
Expected: FAIL — cannot find module `_lib/pricing.js`.

- [ ] **Step 3: Implement `netlify/functions/_lib/pricing.js`**

Requirements the tests pin down:
- Build a `Map` from product id for O(1) lookup.
- Reject non-integer or non-positive quantities with `BAD_QUANTITY`.
- Merge duplicate `productId` entries before pricing.
- Read only `productId` and `quantity` from input — never a client-supplied price.
- Round every money field with a `round2` helper (`Math.round(n * 100) / 100`).
- `discountAmount = originalTotal - finalTotal`, so the parts always reconcile.

```js
const { products } = require('../../../js/products.js');

const DISCOUNT_PERCENT = 80;
const byId = new Map(products.map((p) => [p.id, p]));
const round2 = (n) => Math.round(n * 100) / 100;

const fail = (code, message) => {
  const err = new Error(message);
  err.code = code;
  throw err;
};
// ...priceOrder implementation
module.exports = { priceOrder, DISCOUNT_PERCENT };
```

- [ ] **Step 4: Run the tests**

Run: `node --test tests/pricing.test.js`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add netlify/functions/_lib/pricing.js tests/pricing.test.js
git commit -m "feat: recompute order pricing server-side from the shared catalog"
```

---

## Task 3: Customer validation

**Files:**
- Create: `netlify/functions/_lib/validate.js`
- Test: `tests/validate.test.js`

**Interfaces:**
- Produces: `validateCustomer(raw: object)` →
  `{ ok: true, value: {name, phone, fulfillment, address} }` or
  `{ ok: false, errors: {[field]: string} }`
- `phone` is normalised to bare 10 digits (strips `+91`, `91`, leading `0`, spaces, hyphens).
- `fulfillment` is `"delivery"` or `"pickup"`; anything else is an error.
- `address` required and 5–300 chars when `delivery`; forced to `""` when `pickup`.
- `name` trimmed, 2–80 chars.

- [ ] **Step 1: Write the failing test**

```js
// tests/validate.test.js
const test = require('node:test');
const assert = require('node:assert');
const { validateCustomer } = require('../netlify/functions/_lib/validate.js');

const delivery = {
  name: 'Ravi Kumar', phone: '9345557536',
  fulfillment: 'delivery', address: '12 Main Road, Sivakasi'
};

test('accepts a valid delivery order', () => {
  const r = validateCustomer(delivery);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.value.name, 'Ravi Kumar');
  assert.strictEqual(r.value.phone, '9345557536');
});

test('normalises phone formats to 10 digits', () => {
  for (const input of ['+91 93455 57536', '9345557536', '09345557536',
                       '919345557536', '93455-57536']) {
    const r = validateCustomer({ ...delivery, phone: input });
    assert.strictEqual(r.ok, true, `${input} should be accepted`);
    assert.strictEqual(r.value.phone, '9345557536', `${input} normalises`);
  }
});

test('rejects phone numbers that are not Indian mobiles', () => {
  for (const bad of ['12345', '1234567890', '5345557536', '', '   ',
                     'abcdefghij', '93455575361234']) {
    const r = validateCustomer({ ...delivery, phone: bad });
    assert.strictEqual(r.ok, false, `${bad} must be rejected`);
    assert.ok(r.errors.phone);
  }
});

test('requires a name of sensible length', () => {
  assert.strictEqual(validateCustomer({ ...delivery, name: '' }).ok, false);
  assert.strictEqual(validateCustomer({ ...delivery, name: ' A ' }).ok, false);
  assert.strictEqual(validateCustomer({ ...delivery, name: 'x'.repeat(81) }).ok, false);
  assert.strictEqual(validateCustomer({ ...delivery, name: '  Ravi  ' }).value.name, 'Ravi');
});

test('requires an address for delivery', () => {
  const r = validateCustomer({ ...delivery, address: '' });
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.address);
});

test('pickup needs no address and clears any supplied one', () => {
  const r = validateCustomer({
    name: 'Ravi', phone: '9345557536',
    fulfillment: 'pickup', address: 'ignored'
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.value.address, '');
});

test('rejects an unknown fulfillment mode', () => {
  const r = validateCustomer({ ...delivery, fulfillment: 'teleport' });
  assert.strictEqual(r.ok, false);
  assert.ok(r.errors.fulfillment);
});

test('reports every bad field at once', () => {
  const r = validateCustomer({ name: '', phone: 'x', fulfillment: 'delivery', address: '' });
  assert.strictEqual(r.ok, false);
  assert.deepStrictEqual(
    Object.keys(r.errors).sort(), ['address', 'name', 'phone']
  );
});

test('survives junk input without throwing', () => {
  for (const junk of [null, undefined, 'string', 42, []]) {
    assert.strictEqual(validateCustomer(junk).ok, false);
  }
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/validate.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `netlify/functions/_lib/validate.js`**

Phone normalisation order matters: strip non-digits, then `+91`/`91` prefix (only when the result leaves 10 digits), then a single leading `0`. Validate the final value against `/^[6-9]\d{9}$/` — Indian mobiles never start below 6.

Collect errors into an object rather than returning on the first failure, so the form can highlight every bad field in one pass.

```js
const PHONE_RE = /^[6-9]\d{9}$/;
const FULFILLMENT = new Set(['delivery', 'pickup']);

function normalisePhone(raw) { /* ... */ }
function validateCustomer(raw) { /* ... */ }

module.exports = { validateCustomer, normalisePhone, PHONE_RE, FULFILLMENT };
```

- [ ] **Step 4: Run the tests**

Run: `node --test tests/validate.test.js`
Expected: PASS, 9 tests.

- [ ] **Step 5: Commit**

```bash
git add netlify/functions/_lib/validate.js tests/validate.test.js
git commit -m "feat: validate and normalise customer details"
```

---

## Task 4: Invoice numbering

**Files:**
- Create: `netlify/functions/_lib/invoice.js`
- Test: `tests/invoice.test.js`

**Interfaces:**
- Produces:
  - `formatInvoiceNo(date: Date, seq: number)` → `"AK-20260820-0001"`
  - `counterIdFor(date: Date)` → `"invoice-20260820"`
  - `nextInvoiceNo(db, date)` → `Promise<string>`, atomic via `db.runTransaction`
- `formatInvoiceNo` and `counterIdFor` are pure and unit-tested. `nextInvoiceNo` needs Firestore and is covered by the manual QA checklist in Task 11.

- [ ] **Step 1: Write the failing test**

```js
// tests/invoice.test.js
const test = require('node:test');
const assert = require('node:assert');
const { formatInvoiceNo, counterIdFor } = require('../netlify/functions/_lib/invoice.js');

test('formats to AK-YYYYMMDD-####', () => {
  assert.strictEqual(formatInvoiceNo(new Date('2026-08-20T10:00:00'), 1),
    'AK-20260820-0001');
});

test('zero-pads the sequence to four digits', () => {
  const d = new Date('2026-08-20T10:00:00');
  assert.strictEqual(formatInvoiceNo(d, 7), 'AK-20260820-0007');
  assert.strictEqual(formatInvoiceNo(d, 42), 'AK-20260820-0042');
  assert.strictEqual(formatInvoiceNo(d, 1234), 'AK-20260820-1234');
});

test('does not truncate a sequence past 9999', () => {
  assert.strictEqual(formatInvoiceNo(new Date('2026-08-20T10:00:00'), 12345),
    'AK-20260820-12345');
});

test('zero-pads single-digit months and days', () => {
  assert.strictEqual(formatInvoiceNo(new Date('2026-01-05T10:00:00'), 1),
    'AK-20260105-0001');
});

test('counter id is derived from the same date', () => {
  assert.strictEqual(counterIdFor(new Date('2026-08-20T10:00:00')),
    'invoice-20260820');
});

test('two orders on the same day share a counter, different days do not', () => {
  const a = counterIdFor(new Date('2026-08-20T01:00:00'));
  const b = counterIdFor(new Date('2026-08-20T23:00:00'));
  const c = counterIdFor(new Date('2026-08-21T01:00:00'));
  assert.strictEqual(a, b);
  assert.notStrictEqual(a, c);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/invoice.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `netlify/functions/_lib/invoice.js`**

`padStart(4, '0')` pads without truncating, so sequence 12345 stays intact rather than silently colliding.

`nextInvoiceNo` runs a Firestore transaction against `counters/invoice-YYYYMMDD`, reading `seq`, writing `seq + 1`, and returning the new value. The transaction is what makes concurrent checkouts safe — this is the fix for the `localStorage` collision described in spec §2.2.

```js
function ymd(date) { /* local-time YYYYMMDD */ }
function formatInvoiceNo(date, seq) {
  return `AK-${ymd(date)}-${String(seq).padStart(4, '0')}`;
}
function counterIdFor(date) { return `invoice-${ymd(date)}`; }

async function nextInvoiceNo(db, date = new Date()) {
  const ref = db.collection('counters').doc(counterIdFor(date));
  const seq = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const next = (snap.exists ? snap.data().seq : 0) + 1;
    tx.set(ref, { seq: next }, { merge: true });
    return next;
  });
  return formatInvoiceNo(date, seq);
}

module.exports = { formatInvoiceNo, counterIdFor, nextInvoiceNo };
```

- [ ] **Step 4: Run the tests**

Run: `node --test tests/invoice.test.js`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add netlify/functions/_lib/invoice.js tests/invoice.test.js
git commit -m "feat: atomic per-day invoice numbering"
```

---

## Task 5: WhatsApp message builder (shared, dual-export)

Used by both the checkout page and the admin panel. Exported for the browser as globals and for `node:test` via the same `module.exports` trick as the catalog.

**Files:**
- Rewrite: `js/whatsapp.js` (replaces the fake-progress modal entirely)
- Test: `tests/message.test.js`

**Interfaces:**
- Produces (on `window` and `module.exports`):
  - `buildOrderMessage(order)` → plain unencoded string
  - `buildWhatsAppUrl(ownerNumber, message)` → `https://wa.me/<n>?text=<encoded>`
  - `openWhatsAppSafely(tab, url)` → `true` if the tab was navigated, `false` if it must fall back to a visible link
  - `MAX_ENCODED_LEN = 3500`
- `order` shape: `{ invoiceNo, createdAt, customer:{name,phone,fulfillment,address}, items:[{name,quantity,originalRate,discountPercent,finalRate,lineTotal}], totals:{originalTotal,discountAmount,finalTotal,totalItems} }`

- [ ] **Step 1: Write the failing test**

```js
// tests/message.test.js
const test = require('node:test');
const assert = require('node:assert');
const {
  buildOrderMessage, buildWhatsAppUrl, MAX_ENCODED_LEN
} = require('../js/whatsapp.js');

const order = {
  invoiceNo: 'AK-20260820-0001',
  createdAt: '2026-08-20T10:00:00.000Z',
  customer: { name: 'Ravi Kumar', phone: '9345557536',
              fulfillment: 'delivery', address: '12 Main Road, Sivakasi' },
  items: [
    { name: '3" Kur uvi', quantity: 2, originalRate: 55,
      discountPercent: 80, finalRate: 11, lineTotal: 22 },
    { name: '100 wala', quantity: 1, originalRate: 200,
      discountPercent: 80, finalRate: 40, lineTotal: 40 }
  ],
  totals: { originalTotal: 310, discountAmount: 248,
            finalTotal: 62, totalItems: 3 }
};

test('includes invoice, customer block and totals', () => {
  const m = buildOrderMessage(order);
  assert.match(m, /AK-20260820-0001/);
  assert.match(m, /Ravi Kumar/);
  assert.match(m, /9345557536/);
  assert.match(m, /12 Main Road, Sivakasi/);
  assert.match(m, /62/);
});

test('lists every line item', () => {
  const m = buildOrderMessage(order);
  assert.match(m, /3" Kur uvi/);
  assert.match(m, /100 wala/);
});

test('never uses the rupee sign', () => {
  // encodes to %E2%82%B9 (9 chars) and wrecks the URL budget
  assert.ok(!buildOrderMessage(order).includes('₹'));
  assert.match(buildOrderMessage(order), /Rs\./);
});

test('labels pickup orders and omits the address line', () => {
  const m = buildOrderMessage({
    ...order,
    customer: { ...order.customer, fulfillment: 'pickup', address: '' }
  });
  assert.match(m, /Pickup/i);
  assert.ok(!m.includes('12 Main Road'));
});

test('builds a wa.me url with the encoded text', () => {
  const url = buildWhatsAppUrl('919345557536', 'hello world');
  assert.ok(url.startsWith('https://wa.me/919345557536?text='));
  assert.match(url, /hello%20world/);
});

test('strips punctuation from the owner number', () => {
  assert.ok(buildWhatsAppUrl('+91 93455 57536', 'x')
    .startsWith('https://wa.me/919345557536?text='));
});

test('stays under the length budget for a huge order', () => {
  const big = {
    ...order,
    items: Array.from({ length: 126 }, (_, i) => ({
      name: `Very Long Product Name Number ${i}`, quantity: 9,
      originalRate: 999, discountPercent: 80, finalRate: 199.8, lineTotal: 1798.2
    })),
    totals: { originalTotal: 1132866, discountAmount: 906292.8,
              finalTotal: 226573.2, totalItems: 1134 }
  };
  const url = buildWhatsAppUrl('919345557536', buildOrderMessage(big));
  assert.ok(url.length - 'https://wa.me/919345557536?text='.length <= MAX_ENCODED_LEN,
    `encoded length ${url.length} exceeds budget`);
});

test('truncated messages still carry invoice and final total', () => {
  const big = {
    ...order,
    items: Array.from({ length: 126 }, (_, i) => ({
      name: `Very Long Product Name Number ${i}`, quantity: 9,
      originalRate: 999, discountPercent: 80, finalRate: 199.8, lineTotal: 1798.2
    })),
    totals: { originalTotal: 1132866, discountAmount: 906292.8,
              finalTotal: 226573.2, totalItems: 1134 }
  };
  const m = buildOrderMessage(big);
  assert.match(m, /AK-20260820-0001/);
  assert.match(m, /226573\.20|226573\.2/);
  assert.match(m, /more item/i);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/message.test.js`
Expected: FAIL — old `js/whatsapp.js` exports nothing and has no such functions.

- [ ] **Step 3: Rewrite `js/whatsapp.js`**

Delete the entire existing DOMContentLoaded block — that removes the unrequested PDF download at line 55 and the misleading `alert()` at line 71 (spec §2.1 and §2.5).

Build the full message first, encode it, and only if it exceeds `MAX_ENCODED_LEN` rebuild with the item list capped and a `... +N more items — see invoice <no>` line. Header, customer block and totals are never dropped.

```js
(function (root) {
  'use strict';
  const MAX_ENCODED_LEN = 3500;
  const money = (n) => 'Rs.' + Number(n).toFixed(2);

  function buildOrderMessage(order, itemLimit) { /* ... */ }
  function buildWhatsAppUrl(ownerNumber, message) { /* ... */ }
  function openWhatsAppSafely(tab, url) {
    if (tab && !tab.closed) { tab.location.href = url; return true; }
    return false;
  }

  const api = { buildOrderMessage, buildWhatsAppUrl, openWhatsAppSafely, MAX_ENCODED_LEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 4: Run the tests**

Run: `node --test tests/message.test.js`
Expected: PASS, 8 tests.

- [ ] **Step 5: Confirm the auto-download call is gone**

Run: `grep -n "generateAndDownloadPDF" js/`
Expected: matches only in `js/pdf.js` (the definition and the two button handlers). No match in `js/whatsapp.js`.

- [ ] **Step 6: Commit**

```bash
git add js/whatsapp.js tests/message.test.js
git commit -m "feat: shared wa.me message builder; drop unrequested PDF download"
```

---

## Task 6: HTTP helpers, Admin SDK singleton, and public-config

First deployable endpoint. Proves the function pipeline and env wiring before any Firestore write exists.

**Files:**
- Create: `netlify/functions/_lib/http.js`, `netlify/functions/_lib/firebaseAdmin.js`, `netlify/functions/public-config.js`
- Test: `tests/http.test.js`

**Interfaces:**
- `http.js` produces: `json(statusCode, body, extraHeaders?)`, `parseJsonBody(event)` (throws with `.code = 'BAD_JSON'`), `guardMethod(event, method)` (returns a response object or `null`)
- `firebaseAdmin.js` produces: `getDb()` → Firestore instance, `getAuth()` → Auth instance. Parses `FIREBASE_SERVICE_ACCOUNT` once; throws a clear error naming the env var if missing or unparseable.
- `public-config.js`: `GET /api/public-config` → `{ firebase: {...}, ownerWhatsApp }`

- [ ] **Step 1: Write the failing test**

```js
// tests/http.test.js
const test = require('node:test');
const assert = require('node:assert');
const { json, parseJsonBody, guardMethod } = require('../netlify/functions/_lib/http.js');

test('json builds a Netlify response', () => {
  const r = json(201, { ok: true });
  assert.strictEqual(r.statusCode, 201);
  assert.strictEqual(r.headers['Content-Type'], 'application/json');
  assert.deepStrictEqual(JSON.parse(r.body), { ok: true });
});

test('json sets no-store so orders are never cached', () => {
  assert.match(json(200, {}).headers['Cache-Control'], /no-store/);
});

test('parseJsonBody reads a plain body', () => {
  assert.deepStrictEqual(parseJsonBody({ body: '{"a":1}' }), { a: 1 });
});

test('parseJsonBody decodes base64 bodies', () => {
  const event = { body: Buffer.from('{"a":2}').toString('base64'),
                  isBase64Encoded: true };
  assert.deepStrictEqual(parseJsonBody(event), { a: 2 });
});

test('parseJsonBody rejects malformed json', () => {
  assert.throws(() => parseJsonBody({ body: 'not json' }),
    (e) => e.code === 'BAD_JSON');
});

test('guardMethod passes the right verb and blocks others', () => {
  assert.strictEqual(guardMethod({ httpMethod: 'POST' }, 'POST'), null);
  const blocked = guardMethod({ httpMethod: 'GET' }, 'POST');
  assert.strictEqual(blocked.statusCode, 405);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/http.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `_lib/http.js`**

`Cache-Control: no-store` matters here: order responses must never sit in a CDN or browser cache.

- [ ] **Step 4: Implement `_lib/firebaseAdmin.js`**

Lazy singleton — Netlify reuses warm containers, and `initializeApp` throws if called twice. Guard on `getApps().length`.

**Use the modular entry points.** The namespaced style (`admin.credential.cert()`, `admin.firestore()`, `admin.firestore.FieldValue`) was removed in firebase-admin v13; on v14 `require('firebase-admin').credential` is `undefined` and the function will crash at runtime.

```js
const { initializeApp, cert, getApps, getApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth: getFirebaseAuth } = require('firebase-admin/auth');

function init() {
  if (getApps().length) return getApp();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
  let creds;
  try { creds = JSON.parse(raw); }
  catch { throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON'); }
  return initializeApp({ credential: cert(creds) });
}
const getDb = () => getFirestore(init());
const getAuth = () => getFirebaseAuth(init());
module.exports = { getDb, getAuth, FieldValue, Timestamp, init };
```

Call sites use `FieldValue.serverTimestamp()` and `FieldValue.increment(1)` directly — `FieldValue` is an object, not a factory.

- [ ] **Step 5: Implement `netlify/functions/public-config.js`**

Returns only the six public web-config values plus the owner number. Never reads `FIREBASE_SERVICE_ACCOUNT`. Responds `500` with a clear message if any required var is missing, so a misconfigured deploy fails loudly rather than producing a half-initialised Firebase client.

- [ ] **Step 6: Run the full suite**

Run: `npm test`
Expected: PASS — catalog, pricing, validate, invoice, message, http.

- [ ] **Step 7: Commit**

```bash
git add netlify/functions/_lib/http.js netlify/functions/_lib/firebaseAdmin.js netlify/functions/public-config.js tests/http.test.js
git commit -m "feat: function helpers, Admin SDK singleton, public-config endpoint"
```

---

## Task 7: create-order function

**Files:**
- Create: `netlify/functions/create-order.js`

**Interfaces:**
- Consumes: `priceOrder` (Task 2), `validateCustomer` (Task 3), `nextInvoiceNo` (Task 4), `getDb` (Task 6), `json`/`parseJsonBody`/`guardMethod` (Task 6)
- Produces: `POST /api/create-order` per spec §7.

- [ ] **Step 1: Implement the handler**

Order of operations, which the spec's guarantee depends on:

1. `guardMethod(event, 'POST')`
2. `parseJsonBody` → `400` on `BAD_JSON`
3. Require a non-empty string `clientRef`; `400` otherwise
4. **Idempotency:** query `orders` where `clientRef ==`, limit 1. If found, return `200` with the existing order — never a duplicate
5. `validateCustomer` → `422` with the `errors` object
6. `priceOrder` → `422` with the error code
7. If `clientTotal` is a number and differs from `totals.finalTotal` by more than `0.01` → `422` `TOTAL_MISMATCH`
8. `nextInvoiceNo(db)`
9. `db.collection('orders').add({...})` with `createdAt: FieldValue.serverTimestamp()`, `status: 'pending'`, `whatsapp: { status: 'not_opened', linkOpenedAt: null, openCount: 0 }`
10. Return `201` with `orderId`, `invoiceNo`, `createdAt` (ISO), `totals`, `items` — **no customer block**

- [ ] **Step 2: Verify the no-PII rule by inspection**

Run: `grep -n "customer" netlify/functions/create-order.js`
Expected: `customer` appears in validation and in the Firestore write only — never inside the success response object.

- [ ] **Step 3: Commit**

```bash
git add netlify/functions/create-order.js
git commit -m "feat: create-order endpoint with idempotency and server-side pricing"
```

---

## Task 8: whatsapp-opened and admin-order-status functions

**Files:**
- Create: `netlify/functions/whatsapp-opened.js`, `netlify/functions/admin-order-status.js`

**Interfaces:**
- `POST /api/whatsapp-opened` — body `{ orderId, clientRef }`. Loads the order, returns `403` unless the stored `clientRef` matches, then sets `whatsapp.status='link_opened'`, `whatsapp.linkOpenedAt=serverTimestamp()`, increments `whatsapp.openCount`. Returns `200 {ok:true}`.
- `POST /api/admin-order-status` — `Authorization: Bearer <Firebase ID token>`, body `{ orderId, status }`. `verifyIdToken`, then confirm `admins/{uid}` exists, then write. `401` without a valid token, `403` when not an admin, `422` for a status outside `confirmed|delivered|cancelled|pending|sent`.

- [ ] **Step 1: Implement `whatsapp-opened.js`**

The `clientRef` check is the whole security model here: the endpoint is public, so possession of the matching `clientRef` is what proves the caller is the customer who just placed the order.

- [ ] **Step 2: Implement `admin-order-status.js`**

Verify the token *and* the admin roster — a valid Firebase token only proves someone signed in, not that they are the owner.

- [ ] **Step 3: Commit**

```bash
git add netlify/functions/whatsapp-opened.js netlify/functions/admin-order-status.js
git commit -m "feat: whatsapp-opened and admin status endpoints"
```

---

## Task 9: Checkout form and billing page rewiring

**Files:**
- Modify: `pages/billing.html`, `js/billing.js`, `js/pdf.js`
- Create: `js/checkout.js`, additions to `css/billing.css`

**Interfaces:**
- Consumes: `buildOrderMessage`, `buildWhatsAppUrl`, `openWhatsAppSafely` (Task 5)
- Produces: `window.currentOrder` set after a successful save, for `js/pdf.js`

- [ ] **Step 1: Edit `pages/billing.html`**

- Add the customer form above the actions: `#custName`, `#custPhone`, radio `fulfillment` (`delivery` default / `pickup`), `#custAddress` in a `#addressGroup` wrapper, each with an `.field-error` span.
- Rename the primary button to **"Place Order"** (`#placeOrderBtn`).
- **Delete the entire `#whatsappModal` block** (lines 107-129) — the fake 5-step progress list.
- Replace `#whatsappOpenedState` copy with a confirmation panel: `#confirmInvoiceNo`, "WhatsApp opened — please press Send to notify the shop", a `#waFallbackLink` (hidden by default), and the existing Download/Back buttons.
- Add `<script src="../js/checkout.js"></script>` after `whatsapp.js`.
- Remove the duplicate jsPDF/html2canvas `<script>` tags — they are loaded twice, in `<head>` (lines 14-15) and again at lines 181-182.

- [ ] **Step 2: Edit `js/billing.js`**

- Delete `generateInvoiceMeta()` entirely (lines 14-47) — the `localStorage` counter is replaced by server-issued numbers (spec §2.2).
- Show `#invoiceNo` as `—` until the server responds.
- Fix line 74: `${product.tamilName ? '<div ...>' + product.tamilName + '</div>' : ''}` — matching the guard `js/app.js:253` already uses (spec §2.4).
- Keep `renderInvoice()` and the empty-cart redirect exactly as they are.

- [ ] **Step 3: Edit `js/pdf.js`**

- Fix line 31 with the same `tamilName` guard.
- Read the invoice number from `window.currentOrder` when present, falling back to the on-page value.
- Add a customer block (name, phone, fulfillment, address) to the PDF template when `window.currentOrder` exists.
- Leave the two button handlers at lines 90-104 untouched — they are the *correct* manual download path.

- [ ] **Step 4: Write `js/checkout.js`**

The popup-safe sequence from spec §2.5 — the ordering is the point:

```js
placeOrderBtn.addEventListener('click', async () => {
  const errors = validateForm();
  if (errors) { showFieldErrors(errors); return; }

  // Claim the tab NOW, while we still hold user activation.
  const waTab = window.open('', '_blank');

  try {
    const order = await postJson('/api/create-order', payload);   // must succeed first
    const url = buildWhatsAppUrl(ownerNumber, buildOrderMessage({ ...order, customer }));
    if (!openWhatsAppSafely(waTab, url)) showFallbackLink(url);   // iOS may still refuse
    fetch('/api/whatsapp-opened', { ... });                       // fire and forget
    showConfirmation(order);
    clearCart();
  } catch (err) {
    if (waTab && !waTab.closed) waTab.close();
    showError(err);              // cart preserved, no invoice burned
  }
});
```

- `clientRef` is a `crypto.randomUUID()` generated once per page load and reused on retry, so a double-click cannot create two orders.
- Disable the button while in flight.
- Fetch `/api/public-config` on page load for `ownerWhatsApp`.

- [ ] **Step 5: Add form styles to `css/billing.css`**

Use the existing `:root` tokens only — `--border`, `--radius`, `--text-muted`, `--accent-red` for `.field-error`. No new colours.

- [ ] **Step 6: Manual QA**

- [ ] Load `pages/billing.html` with items in the cart — **no PDF downloads** (spec §2.1)
- [ ] "Download Bill PDF" still downloads on click
- [ ] Submitting an empty form shows inline errors and sends no request
- [ ] Choosing Pickup hides and clears the address field
- [ ] A valid order opens WhatsApp in a new tab with the full prefilled message
- [ ] Blocking popups shows the visible fallback link and the order still saves
- [ ] Double-clicking Place Order creates exactly one Firestore document
- [ ] No product row shows the word "undefined" (spec §2.4)

- [ ] **Step 7: Commit**

```bash
git add pages/billing.html js/billing.js js/pdf.js js/checkout.js css/billing.css
git commit -m "feat: checkout form, server invoice numbers, popup-safe WhatsApp hand-off"
```

---

## Task 10: Admin panel

**Files:**
- Create: `admin/index.html`, `js/admin.js`, `css/admin.css`

**Interfaces:**
- Consumes: `/api/public-config` (Task 6), `buildOrderMessage`/`buildWhatsAppUrl` (Task 5), `/api/admin-order-status` (Task 8)

- [ ] **Step 1: Build `admin/index.html`**

Two panels toggled by auth state: `#loginPanel` (email, password, error) and `#dashboardPanel` (filter bar, orders table, detail view, sign-out). Loads `../js/whatsapp.js` as a classic script first, then `../js/admin.js` as `type="module"`.

- [ ] **Step 2: Write `js/admin.js`**

```js
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, query, orderBy, limit, where, getDocs }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
```

- Fetch `/api/public-config`, then `initializeApp`.
- `onAuthStateChanged` switches panels.
- Query: `orderBy('createdAt','desc')`, `limit(500)`, plus `where('createdAt','>=',from)` / `'<='` when a date range is set.
- **Filter invoice number, name and phone in the browser** — Firestore has no substring search (spec §11.1).
- Row click opens the detail view: full customer block and every line item.
- "Re-open WhatsApp link" rebuilds the same URL via the shared builder.
- Status buttons `POST /api/admin-order-status` with `await user.getIdToken()` as a bearer token.
- Label `link_opened` as **"WhatsApp opened — not confirmed sent"**.

- [ ] **Step 3: Write `css/admin.css`**

Import nothing; rely on `css/style.css` tokens already in scope. Status pills reuse `--accent-green`, `--accent-gold`, `--text-muted`.

- [ ] **Step 4: Manual QA**

- [ ] `/admin` shows the login form, no order data in the DOM or network tab
- [ ] Wrong password shows an error and fetches nothing
- [ ] A signed-in non-admin (no `admins/{uid}` doc) is refused by the rules
- [ ] Orders list newest-first with all required columns
- [ ] Each filter narrows the list; combined filters intersect
- [ ] Detail view shows the full customer block and every line item
- [ ] "Re-open WhatsApp link" opens the same prefilled message
- [ ] Marking `confirmed`/`delivered` persists across a reload

- [ ] **Step 5: Commit**

```bash
git add admin/index.html js/admin.js css/admin.css
git commit -m "feat: authenticated admin order panel"
```

---

## Task 11: Firebase setup guide and README

**Files:**
- Create: `docs/FIREBASE_SETUP.md`
- Modify: `README.md`

- [ ] **Step 1: Write `docs/FIREBASE_SETUP.md`**

Exact console click-paths for: creating the project; enabling Firestore in **production mode** (`asia-south1`); enabling Email/Password auth and creating the single owner account; copying the owner's UID into an `admins/{uid}` document with `{ role: "owner" }`; **Project settings → General → Your apps → Web app** for the six public config values; **Project settings → Service accounts → Generate new private key** for `FIREBASE_SERVICE_ACCOUNT`; flattening that JSON to one line; pasting all eight vars into **Netlify → Site configuration → Environment variables**; and deploying rules with `firebase deploy --only firestore:rules`.

State plainly which values are secret: only `FIREBASE_SERVICE_ACCOUNT`.

- [ ] **Step 2: Update `README.md`**

Add: local dev via `netlify dev` (functions need it — a bare static server has no `/api`), `npm test`, env var setup, and a note that `.env` is gitignored.

- [ ] **Step 3: Commit**

```bash
git add docs/FIREBASE_SETUP.md README.md
git commit -m "docs: Firebase console setup guide and updated README"
```

---

## Self-Review

**Spec coverage**

| Spec section | Task |
| --- | --- |
| §2.1 auto-download | 5 (removal), 9 (QA) |
| §2.2 invoice collisions | 4, 9 |
| §2.3 client-side prices | 2, 7 |
| §2.4 `tamilName` | 9 |
| §2.5 popup blocking | 5, 9 |
| §4 data model | 7 |
| §5 security rules | 1 |
| §6 file structure | all |
| §7 API contracts | 6, 7, 8 |
| §8 checkout flow | 9 |
| §9 message format | 5 |
| §10 error handling | 7, 9 |
| §11 admin panel | 10 |
| §11.1 query strategy | 10 |
| §12 env vars | 1, 6, 11 |
| §13 testing | 1-6 unit, 9-10 manual QA |

No gaps.

**Type consistency**

`priceOrder` returns `{items, totals}` and is consumed as such in Task 7. `validateCustomer` returns `{ok, value|errors}`, consumed in Task 7. `buildOrderMessage`/`buildWhatsAppUrl`/`openWhatsAppSafely` are named identically in Tasks 5, 9 and 10. `getDb`/`getAuth` are named identically in Tasks 6, 7 and 8. The order shape in Task 5's `buildOrderMessage` matches the Firestore document in Task 7 plus the client-held `customer` block.

**Known deviation:** `_lib/message.js` from spec §6 is intentionally not built — see Global Constraints.
