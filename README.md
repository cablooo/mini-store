# Kiln: a small e-commerce store

A full-stack online shop for a fictional ceramics studio. It covers a product catalogue, a persistent cart, a three-step checkout with promo codes and simulated payment, and an admin area for products, stock and orders.

**Live demo:** https://cablooo.github.io/mini-store/

> The live demo is a static build. Its API runs in the browser on `localStorage` and uses the **same checkout rules** as the Express server. Try promo code `WELCOME10`, and open *Studio admin* with the one-click demo account.

![Shop page](docs/screenshots/shop.png)

| Checkout | Admin dashboard |
| --- | --- |
| ![Checkout with promo code](docs/screenshots/checkout.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |
| ![Cart drawer](docs/screenshots/cart.png) | ![Product editor with live illustration preview](docs/screenshots/admin-product-editor.png) |

## Features

**Storefront**
- Catalogue with category filters, search and sorting (featured, newest, price)
- Product pages with stock status, quantity limits and related items
- Slide-over cart saved in `localStorage`, with a free-shipping progress bar
- Three-step checkout (details, delivery, payment) with inline validation, a Luhn check on card numbers, expiry validation and promo codes
- Order confirmation page that can be reloaded and looked up later with the order number plus email

**Admin ("Studio")**
- Revenue, order count, average order and units sold, plus a 14-day revenue chart, top products and a low-stock list
- Product editor (price, sale price, stock, details, archive or feature, photo), with a **live preview** of the product image
- Orders table with status filter, expandable order details and status changes. Cancelling an order **restocks** its items.

**Engineering details**
- **The server never trusts client prices.** The cart sends only product ids and quantities. Prices, discounts and shipping are calculated on the server by the shared `computeTotals`, the same function the cart UI uses for display, so customers always see exactly what they'll pay.
- **Stock is checked and decremented in a single SQLite transaction.** If any line is short, the whole order fails and nothing changes. A `CHECK (stock >= 0)` constraint is the last line of defence.
- Order lines store a **snapshot** of the name and price, so later catalogue edits never rewrite order history.
- Card numbers never leave the browser. Only the brand and last four digits are sent.
- **Responsive product photos with a drawn fallback.** Photos load from Unsplash's image CDN with a `srcset`, so phones download small files and large screens get sharp ones. A product without a photo, or whose photo fails to load, falls back to an SVG drawing generated from a few parameters (shape, glaze, accent, pattern, background tint), seeded per product so it is stable across renders.
- Admin routes and the chart library are code-split out of the storefront bundle.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, lucide-react |
| Backend | Node.js, Express 5, better-sqlite3, Zod, bcryptjs, jsonwebtoken |
| Tooling | npm workspaces, tsx, ESLint, node:test, gh-pages |

## Getting started

Requires **Node.js 20.19+ or 22.12+**.

```bash
git clone https://github.com/cablooo/mini-store.git
cd mini-store
npm install
cp server/.env.example server/.env   # optional: defaults work locally
npm run dev
```

- Shop: http://localhost:5174
- API: http://localhost:4100

The SQLite database is created and seeded (16 products, two weeks of orders) on first run. `npm run seed` resets it.

**Admin login:** `admin@kiln.store` / `admin123` (also available as a one-click button on the admin sign-in page)

**Promo codes:** `WELCOME10` (10% off), `KILN20` (20% off)

**Test card:** `4242 4242 4242 4242`, any future expiry, any CVC

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API (watch mode) + Vite dev server |
| `npm run build` && `npm start` | Production build. Express serves the API and the built shop on port 4100. |
| `npm test` | API tests: server-side pricing, stock transaction, promo validation, order lookup, restock on cancel |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |
| `npm run deploy` | Build the static demo and publish it to GitHub Pages |

## Project structure

```
mini-store/
├── shared/            # Types, pricing, checkout rules, stats, seed catalogue (used by server + demo)
├── server/src/
│   ├── db.ts          # Schema (products, orders, order_items, admins) + seeding
│   ├── repository.ts  # SQL ↔ typed objects; implements the CheckoutStore interface
│   ├── app.ts         # Routes: catalogue, orders, admin
│   └── schemas.ts     # Zod request validation
└── client/src/
    ├── api/           # StoreApi interface: HTTP + in-browser demo implementations
    ├── store/         # Cart context (persisted)
    ├── components/    # ProductArt (SVG generator), CartDrawer, Layout, UI kit
    └── pages/         # Shop, ProductPage, Checkout, OrderConfirmation, admin/*
```

## API overview

| Method | Endpoint | Notes |
| --- | --- | --- |
| GET | `/api/products?category=&q=&sort=` | Active products only |
| GET | `/api/products/:slug` | |
| POST | `/api/orders` | `{ items: [{productId, quantity}], customer, shipping, delivery, promoCode?, payment: {brand, last4} }` |
| GET | `/api/orders/:number?email=` | Customer order lookup |
| POST | `/api/admin/login` | Returns a JWT |
| GET | `/api/admin/stats` | Admin |
| GET / POST / PUT | `/api/admin/products[/:id]` | Admin |
| GET / PATCH | `/api/admin/orders[/:id]` | Admin; cancelling restocks |

## What I learned

- **Pricing has to live in one place.** Sharing `computeTotals` between the cart UI and the order endpoint removed a whole class of "the total changed at checkout" bugs. The server stays authoritative because it only accepts ids and quantities.
- **Transactions make inventory honest.** Wrapping the stock check, the decrement and the order insert in one transaction means a half-failed order can't leave stock wrong. The demo mimics this with snapshot-and-restore.
- **An interface boundary makes a static demo cheap.** Because the checkout rules depend on a tiny `CheckoutStore` interface, the same code runs on SQLite and on `localStorage`.
- **Generative art beats stock photos for prototypes.** Drawing products from parameters made the catalogue cohesive and let the admin editor show a live preview. I also learned that `preserveAspectRatio="slice"` matters once the art sits in non-square frames.
- **Small checkout UX details matter most:** card number formatting, the step indicator, per-field errors, and a "use a test card" shortcut for reviewers.

## Credits

Photos from [Unsplash](https://unsplash.com/license), free to use under the Unsplash License, by Adam Rasheed, Annie Spratt, Raymond Petrik, TA NI, Vladimir Gladkov, TAN Erica, Shigeru Sakuma, John Vid, Prateek Katyal, Lidye, Yana Hurska, 五玄土 ORIENTO, Na visky, Tom Crew, Cami Kaos, Zakkaria Ahmed, Barney Goodman and Taylor Heery.

## License

MIT. Kiln is a fictional studio, and all products, customers and orders are made up.
