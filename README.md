# Akilen Cracker

Storefront and order pipeline for Akilen Cracker Wholesale & Retails,
Madathupatti Village, Sivakasi.

## Features

- **Vanilla JavaScript, HTML5, CSS3** — no framework, no bundler, no build step
- **80% dynamic discount calculation**, recomputed server-side at checkout
- **Responsive design** (mobile, tablet, desktop)
- **Local storage cart**
- **PDF invoice generation** (jsPDF + html2canvas) — on explicit click only
- **Firestore order persistence** via Netlify Functions
- **Prefilled `wa.me` hand-off** — the order reaches the owner in one tap
- **Authenticated admin panel** at `/admin`

## Architecture

The browser never talks to Firestore for writes, and never holds a database
credential. Order writes go through Netlify Functions using the Firebase Admin
SDK; the admin panel reads through the client SDK, gated by `firestore.rules`.

```text
browser  ──POST /api/create-order──>  Netlify Function  ──Admin SDK──>  Firestore
   │                                        │
   │  <── invoiceNo, items, totals ─────────┘   (no customer PII in the response)
   │
   └──> wa.me link, prefilled with the full order
```

Because there is no build step, the browser fetches its (public) Firebase config
at runtime from `/api/public-config` rather than having it baked in at compile
time.

Prices are **never** trusted from the client. `create-order` accepts only product
ids and quantities and recomputes every rupee from `js/products.js`, the same
catalog the storefront renders.

## Getting started

```bash
npm install                 # firebase-admin, for the functions
npm install -g netlify-cli
cp .env.example .env        # fill in the eight values
netlify dev                 # serves the site AND /api/*
```

A plain static server (Live Server, `python -m http.server`) will serve the
catalog fine but every `/api/*` call will 404, so checkout will not work.

**First-time setup:** follow [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md) for
the exact Firebase console steps — creating the project, enabling Firestore and
Auth, creating the owner account, and generating the service account key.

## Tests

```bash
npm test                    # node:test, no test framework needed
```

Covers the pure logic where mistakes cost money: price recomputation against the
real 126-product catalog, invoice number formatting and sequencing, customer
validation and phone normalisation, and the WhatsApp message length guard.

## Project layout

```text
index.html, js/app.js          catalog + cart UI
js/products.js                 126 products; also require()d by the functions
js/cart.js                     cart state and discount maths
pages/billing.html             invoice + checkout form
js/checkout.js                 validate, save, open WhatsApp
js/whatsapp.js                 message builder, shared with the admin panel
js/pdf.js                      PDF invoice, on click only
admin/                         authenticated order panel
netlify/functions/             serverless API; _lib/ holds shared modules
firestore.rules                deny client writes; admin-only reads
docs/                          setup guide, design spec, implementation plan
```

## Environment variables

See `.env.example`. Only `FIREBASE_SERVICE_ACCOUNT` is a genuine secret — the six
`FIREBASE_*` web config values are public identifiers, and the owner's WhatsApp
number is already printed on the site.

## Assets

Product images live in `assets/products/`. Update image paths in
`js/products.js` alongside the product data.
