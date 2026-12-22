# GLAMORE — Your Style. Your Beauty. Your Confidence.

A complete, production-ready **single-vendor e-commerce platform** for a fashion, beauty and lifestyle brand. GLAMORE ships with a polished storefront, a full customer account area, secure Paystack payments, Cloudinary image uploads, real-time inventory and order updates, and a powerful admin studio.

| | |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router 6, TanStack Query 5, React Hook Form + Zod, Framer Motion, Recharts, Socket.IO client |
| **Backend** | Node.js (ESM), Express 4, MongoDB Atlas + Mongoose 8, JWT auth, Zod validation, Multer, Nodemailer, Socket.IO |
| **Payments** | Paystack (redirect checkout + signature-verified webhook + server-side verification) |
| **Media** | Cloudinary (signed uploads/deletes from the admin studio) |
| **Currency** | Nigerian Naira (₦ / NGN) |

---

## Table of contents

1. [Features](#features)
2. [Project structure](#project-structure)
3. [Quick start](#quick-start)
4. [Environment variables](#environment-variables)
5. [Third-party services setup](#third-party-services-setup)
6. [Available scripts](#available-scripts)
7. [How it works](#how-it-works)
8. [API overview](#api-overview)
9. [Going live (production)](#going-live-production)
10. [Troubleshooting](#troubleshooting)

---

## Features

### Storefront
- Premium, responsive and animated shopping experience in the brand palette — black `#171717`, gold `#C9A34E`, cream `#FFF9F0`.
- Home page with hero, categories, featured products, best sellers, new arrivals, brand story and newsletter signup.
- Shop page with category, price, availability and search filters, sorting and pagination — all kept in the URL.
- Product pages with image gallery, variant selector, live stock levels, sale pricing, reviews and related products.
- Persistent cart drawer + cart page, wishlist, guest order tracking, contact form and policy pages.
- Full checkout with saved addresses, coupon codes, delivery note and live shipping calculation.

### Accounts & security
- JWT authentication: short-lived **access token kept in memory** + **rotating refresh token** in an `httpOnly`, `sameSite` cookie (hashed in the database, revocable via `tokenVersion`).
- Registration, login, forgot/reset password, change password, editable profile and address book.
- Customer order history, order detail with live status updates, self-service cancellation of unpaid orders, and "complete payment" for pending orders.
- Rate limiting on auth, checkout, write and general API traffic; request sanitisation against operator injection; Helmet security headers; centralised error handling.

### Payments & orders (Paystack)
- Server-side cart re-pricing — the browser never sends prices or totals.
- **Atomic stock reservation** at checkout using conditional MongoDB updates (with automatic rollback if any line is short).
- Paystack transaction initialisation with a unique order reference; amount and currency are always verified server-side.
- **Idempotent payment confirmation** from both the browser callback (`POST /api/payments/verify`) and the signed Paystack webhook (`POST /api/payments/webhook`, raw-body HMAC-SHA512 verification).
- Unpaid orders expire automatically after `ORDER_EXPIRY_MINUTES` (default 30) and release their reserved stock exactly once.
- 100%-off orders (total ₦0) are confirmed instantly without going to Paystack.
- Coupon engine: percentage or fixed discounts, minimum spend, usage limits, expiry and one-use-per-customer enforcement.
- Order lifecycle: `pending_payment → processing → shipped → delivered`, or `cancelled` (stock released). Admin can add tracking details and timeline notes.

### Admin studio (`/admin`)
- **Dashboard** — revenue, paid orders, average order value, customers, pending items, 14-day sales chart, order status breakdown, recent orders, best sellers and low-stock alerts.
- **Products** — search/filter/sort, publish & feature toggles, full product editor with multi-image upload (Cloudinary, up to 8 images) or image URLs, option/variant editor with per-variant stock and price overrides.
- **Orders** — filters by status/payment/search, full order detail, status transitions, tracking details, internal timeline notes, cancellation with stock release.
- **Customers** — directory with spend stats, detail view (profile, addresses, order history), enable/disable accounts (instantly revokes sessions).
- **Coupons** — create/edit/delete discount codes.
- **Reviews** — approve/hide/delete customer reviews; product ratings recalculate automatically.
- **Messages** — contact-form inbox (read/unread, reply by email, delete) and newsletter subscriber list.
- **Store settings** — brand name, tagline, announcement bar, contact details, social links, flat shipping fee and free-shipping threshold (with live checkout preview).

### Real-time updates (Socket.IO)
- Every shopper and admin receives live inventory updates (`inventory:update`) when stock changes.
- Customers receive live updates for their own orders (`order:updated`) — order tracking and account pages refresh automatically.
- Admins receive `order:created`, `order:new` (paid), `order:updated` and `order:paid_after_cancel` alerts; admin queries refresh in the background.

### Emails
- Order confirmation, payment receipt, status updates, welcome email and password reset.
- If SMTP is not configured, emails are logged to the server console (and password reset returns a development reset link in the API response) so the full flow works out of the box in development.

---

## Project structure

```
Business Platform/
├─ package.json                # Root scripts (dev, build, seed, start)
├─ server/
│  ├─ .env.example
│  └─ src/
│     ├─ app.js                # Express app (webhook raw body, security, routes)
│     ├─ server.js             # HTTP server + Socket.IO + order-expiry job
│     ├─ config/               # env, db, cloudinary, paystack, socket
│     ├─ middleware/           # auth, validate (Zod), error, rate limits
│     ├─ models/               # User, Product, Order, Coupon, Review, Settings, Message/Subscriber
│     ├─ services/             # tokens, email, inventory (atomic stock)
│     ├─ modules/
│     │  ├─ auth/  users/  products/  orders/  payments/
│     │  └─ admin/             # dashboard, products, orders, customers, coupons, reviews, messages, settings
│     ├─ jobs/                 # expire unpaid orders
│     ├─ routes/               # /api router
│     └─ seed/                 # ensureAdmin, createAdmin, seedData, seed
└─ client/
   ├─ .env.example
   └─ src/
      ├─ api/                  # axios client (refresh interceptor) + endpoint helpers
      ├─ context/              # Auth, Cart, Wishlist, Toast providers
      ├─ hooks/                # useSocketEvent, useSettings, useDebounce
      ├─ lib/                  # constants, formatters, socket
      ├─ components/           # ui kit, layout, product, order, admin helpers
      └─ pages/                # storefront, account, admin
```

---

## Quick start

### Prerequisites
- **Node.js 18+** (developed and tested on Node 24) and npm.
- A free **MongoDB Atlas** account (the platform does not use a local MongoDB server).
- Optional but recommended: **Paystack** (test keys) and **Cloudinary** accounts.

### 1. Install dependencies
```bash
npm run install:all
```
This installs the root, `server` and `client` dependencies.

### 2. Configure the server environment
```bash
cp server/.env.example server/.env      # Windows PowerShell: Copy-Item server\.env.example server\.env
```
Open `server/.env` and fill in at least:

- `MONGODB_URI` — your MongoDB Atlas connection string (database name `glamore`).
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — two different long random strings.
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` — the administrator account that the seed script creates.
- `PAYSTACK_SECRET_KEY` (and `PAYSTACK_PUBLIC_KEY`) — from your Paystack dashboard.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — for product image uploads.

The client needs **no** `.env` file for local development — Vite proxies `/api` and `/socket.io` to `http://localhost:5000`.

### 3. Seed the database
```bash
npm run seed
```
The seed script is **idempotent** and safe to re-run. It:
- creates/keeps the store settings (shipping ₦2,500; free shipping from ₦100,000),
- creates the administrator from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (or promotes an existing account with that email; if the admin already exists, its password is synced with `ADMIN_PASSWORD` from `server/.env` and existing admin sessions are signed out),
- adds 28 curated demo products across all seven categories (it skips products whose slug already exists),
- adds two demo coupons: `GLAM10` (10% off orders over ₦50,000) and `WELCOME2000` (₦2,000 off orders over ₦20,000).

> To create only the administrator, run `npm run create-admin --prefix server` (or `npm --prefix server run create-admin`). **Forgot the admin password?** Change `ADMIN_PASSWORD` in `server/.env` and run `npm run create-admin --prefix server` — it updates the existing admin's password to the new value.

### 4. Run the app
```bash
npm run dev
```
- Storefront: **http://localhost:5173**
- API: **http://localhost:5000/api** (health check: `/api/health`)
- Admin studio: **http://localhost:5173/admin** — sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `server/.env`.

---

## Environment variables

### `server/.env`

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | no | `development` (default), `test` or `production`. In production the JWT secrets are mandatory. |
| `PORT` | no | API port (default `5000`). |
| `CLIENT_URL` | yes | Public URL of the storefront, used for CORS, Paystack callback URLs and password-reset links (default `http://localhost:5173`). |
| `MONGODB_URI` | **yes** | MongoDB Atlas connection string, e.g. `mongodb+srv://user:pass@cluster.mongodb.net/glamore?retryWrites=true&w=majority`. |
| `JWT_ACCESS_SECRET` | **yes** | Secret for signing short-lived access tokens. |
| `JWT_REFRESH_SECRET` | **yes** | Different secret for signing refresh tokens. |
| `ACCESS_TOKEN_TTL` | no | Access token lifetime (default `15m`). |
| `REFRESH_TOKEN_DAYS` | no | Refresh token lifetime in days (default `7`). |
| `ADMIN_NAME` | no | Name for the seeded administrator. |
| `ADMIN_EMAIL` | **yes** (seed/admin) | Email for the administrator account. |
| `ADMIN_PASSWORD` | **yes** (seed/admin) | Password (min. 8 characters) for the administrator account. |
| `PAYSTACK_SECRET_KEY` | for payments | Paystack secret key (`sk_test_…` or `sk_live_…`). Used for API calls and webhook signature verification. |
| `PAYSTACK_PUBLIC_KEY` | no | Paystack public key (stored for reference; the redirect flow does not require it in the browser). |
| `CLOUDINARY_CLOUD_NAME` | for uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | for uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | for uploads | Cloudinary API secret. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | no | SMTP email delivery. Leave `SMTP_HOST`/`SMTP_USER` empty to log emails to the console instead. |
| `ORDER_EXPIRY_MINUTES` | no | Minutes before an unpaid order is cancelled and its stock released (default `30`). |

### `client/.env` (production builds only)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the deployed API, including `/api` (e.g. `https://api.glamore.com/api`). Leave empty in development — Vite proxies `/api`. |
| `VITE_SOCKET_URL` | Origin of the Socket.IO server (e.g. `https://api.glamore.com`). Leave empty in development. |

---

## Third-party services setup

### MongoDB Atlas
1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Under **Database Access**, create a database user with a strong password.
3. Under **Network Access**, add your current IP address (and your hosting provider's IPs in production).
4. Click **Connect → Drivers** and copy the connection string. Replace `<password>` and make sure the database name before the `?` is `glamore`.
5. Paste it into `MONGODB_URI` in `server/.env` and run `npm run seed`.

### Paystack
1. Create a Paystack account and use **Test mode** while developing. Copy the **Secret key** and **Public key** from **Settings → API Keys & Webhooks** into `server/.env`.
2. Set your **callback URL** — the app sends `CLIENT_URL/payment/callback` with every transaction, so no dashboard setting is required for redirects. For local development `CLIENT_URL=http://localhost:5173`.
3. **Webhook** (recommended, makes payment confirmation instant and reliable even if the customer closes the browser):
   - In Paystack: **Settings → API Keys & Webhooks → Webhook URL** → set `https://<your-api-domain>/api/payments/webhook`.
   - For local testing, expose your server with a tunnel (e.g. `ngrok http 5000` or `cloudflared tunnel --url http://localhost:5000`) and use the public HTTPS URL + `/api/payments/webhook`.
   - The webhook verifies the `x-paystack-signature` header (HMAC SHA-512 of the raw request body using your secret key) and checks that the amount and currency match the order before marking it paid. Confirmation is idempotent — the callback verification and the webhook can both arrive safely.
4. Test cards and bank-transfer simulation are available in the Paystack test dashboard. Never ship live keys in the repo — `server/.env` is git-ignored.

> If Paystack is not configured, checkout returns a clear "Online payments are not configured yet" error. All other parts of the app keep working.

### Cloudinary
1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Copy **Cloud name**, **API Key** and **API Secret** from the **Programmable Media → Dashboard** into `server/.env`.
3. Uploads from the admin product editor are streamed through the API using Multer memory storage (JPG, PNG or WebP, max 5 MB per file, up to 6 files per request) and stored in the `glamore/products` folder. Removing an image in the editor deletes it from Cloudinary; abandoned uploads are cleaned up automatically when you leave without saving.
4. You can also add products with external image URLs (no Cloudinary required). The 28 demo products use Unsplash URLs.

### SMTP email (optional)
Fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` to deliver real emails (any SMTP provider works — e.g. Resend, SendGrid, Mailgun, Zoho, Gmail app passwords). When SMTP is not configured, emails are printed to the server console and `POST /api/auth/forgot-password` returns `data.devResetUrl` in development so you can still complete a password reset.

---

## Available scripts

Run from the project root:

| Command | What it does |
|---|---|
| `npm run install:all` | Install root, server and client dependencies. |
| `npm run dev` | Start the API (nodemon) and the Vite dev server together. |
| `npm run dev:server` | Start only the API (`http://localhost:5000`). |
| `npm run dev:client` | Start only the Vite dev server (`http://localhost:5173`). |
| `npm run seed` | Seed settings, admin, demo products and demo coupons (idempotent). |
| `npm run build` | Build the production storefront into `client/dist`. |
| `npm start` | Start the API server with `node` (production). |
| `npm test` | Run server tests (`server/tests/*.test.js`). |
| `npm --prefix server run create-admin` | Create, promote or sync the password of the administrator from `server/.env`. |

---

## How it works

### Authentication
- `POST /api/auth/register` / `login` return a short-lived **access token** (kept in memory by the client and sent as `Authorization: Bearer …`) and set a rotating **refresh token** in the `glamore_rt` cookie (`httpOnly`, `sameSite`, `path=/api/auth`, `secure` in production).
- Refresh tokens are stored **hashed** on the user document (`refreshTokens`). Each `POST /api/auth/refresh` rotates the token; reuse of an already-rotated token revokes all sessions for that user for safety.
- `tokenVersion` is bumped on password change/reset and admin account disabling, invalidating every existing session.
- Axios silently refreshes on `401` and retries the original request once.

### Inventory & orders
- Each product has one or more **variants** (`optionName` describes what the variants represent, e.g. Size or Colour), each with its own `stock` and optional price override. Product price = base price; variant price overrides it when set.
- Checkout re-prices every line from the database, merges duplicates, validates coupons, computes shipping (`freeShippingThreshold` vs flat `shippingFee`), then reserves stock atomically in sorted order. If any line cannot be reserved, earlier reservations are rolled back and the checkout is rejected.
- Unpaid orders hold their stock until `expiresAt`. A background job (and lazy checks) cancel expired orders and return stock exactly once (`stockRestored` guard). Cancelling a paid order also releases stock but does **not** trigger a refund — process refunds from the Paystack dashboard.
- Stock changes are broadcast over Socket.IO (`inventory:update`) and reflected in real time on product pages.

### Payments
1. `POST /api/orders/checkout` creates the order (`pending_payment`) with a unique reference and calls Paystack `transaction/initialize` with amount in kobo and callback `CLIENT_URL/payment/callback`. If initialisation fails, the order is cancelled and stock released.
2. The customer pays on Paystack and is redirected to `/payment/callback?reference=…`, where the client calls `POST /api/payments/verify`. The server verifies the transaction directly with Paystack and confirms amount + currency before marking the order paid.
3. Paystack also sends `charge.success` / `charge.failed` webhooks to `POST /api/payments/webhook`. Signatures are checked against the raw body; the handler acknowledges immediately and processes asynchronously.
4. `markOrderPaid` is idempotent: it moves a paid order to `processing`, records payment details, increments product `soldCount`, consumes the coupon, writes the timeline, emails the customer and notifies sockets (including a special alert if a cancelled/expired order was paid — review for refund).
5. If a cancelled order receives a late successful payment, stock cannot be reserved again; the order stays cancelled and admins get an `order:paid_after_cancel` alert to arrange a refund.

### Reviews
- Signed-in customers can submit one review per product (rating 1–5, title, comment). Reviews remain hidden until approved in **Admin → Reviews**.
- "Verified purchase" is set automatically when the customer has a paid/delivered order containing that product.
- Approving/hiding/deleting a review recalculates the product's `ratingAverage` and `ratingCount`.

### Real-time events
| Room | Events |
|---|---|
| `inventory` (everyone) | `inventory:update` — `{ productId, variants: [{ id, stock }], totalStock, deleted? }` |
| `user:{userId}` | `order:updated` — serialized order for that customer |
| `admins` | `order:created`, `order:new` (paid), `order:updated`, `order:paid_after_cancel`, `inventory:update` |

Socket connections authenticate with the access token (guests connect for inventory events only). The admin layout invalidates all `['admin', …]` queries on any event.

---

## API overview

All responses use `{ "success": boolean, "message"?: string, "data"?: …, "errors"?: [{ field, message }] }`. Validation failures return `422`.

### Public / storefront
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/settings` | Public store settings |
| `GET` | `/api/categories` | Categories with published product counts |
| `GET` | `/api/products` | List products (`search, category, minPrice, maxPrice, sort, featured, inStock, page, limit`) |
| `GET` | `/api/products/:slug` | Product detail |
| `GET` | `/api/products/:slug/related` | Related products |
| `GET` | `/api/products/:slug/reviews` | Approved reviews |
| `POST` | `/api/products/:slug/reviews` | Submit review (auth) |
| `POST` | `/api/messages` | Contact form |
| `POST` | `/api/subscribers` | Newsletter signup |

### Auth & customer account
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create customer account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/refresh` | Rotate refresh cookie, get new access token |
| `POST` | `/api/auth/logout` | Revoke refresh token |
| `GET` | `/api/auth/me` | Current user (auth) |
| `POST` | `/api/auth/forgot-password` | Request reset link |
| `POST` | `/api/auth/reset-password` | Reset password with token |
| `PATCH` | `/api/auth/change-password` | Change password (auth) |
| `PATCH` | `/api/users/me` | Update name/phone (auth) |
| `POST` `PATCH` `DELETE` | `/api/users/me/addresses[/:addressId]` | Manage address book (auth) |
| `POST` | `/api/orders/checkout` | Create order + Paystack payment (auth) |
| `GET` | `/api/orders` | My orders (auth) |
| `GET` | `/api/orders/:id` | My order detail (auth) |
| `POST` | `/api/orders/:id/cancel` | Cancel unpaid order (auth) |
| `POST` | `/api/orders/track` | Guest tracking (`orderNumber` + `email`) |
| `POST` | `/api/payments/verify` | Verify a Paystack reference |
| `POST` | `/api/payments/webhook` | Paystack webhook (raw body, signature verified) |

### Admin (`/api/admin/*`, requires admin JWT)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/dashboard` | KPIs, 14-day sales series, status breakdown, recent orders, top products, low stock |
| `GET` `POST` | `/products` | List (`search, category, status, sort, page, limit`) / create |
| `GET` `PUT` `DELETE` | `/products/:id` | Read / update / delete |
| `PATCH` | `/products/:id/flags` | Toggle `isPublished` / `isFeatured` |
| `POST` | `/uploads` | Upload up to 6 images (`multipart/form-data`, field `images`) → `[{ url, publicId }]` |
| `DELETE` | `/uploads` | Delete a Cloudinary asset (`{ publicId }`) |
| `GET` | `/orders` | List (`status, paymentStatus, search, page, limit`) |
| `GET` `PATCH` | `/orders/:id` | Detail / update (`status`, `tracking`, `note`) |
| `GET` | `/customers` | List (`search, status, page, limit`) |
| `GET` | `/customers/:id` | Customer profile, addresses, orders and spend |
| `PATCH` | `/customers/:id/status` | Enable/disable account (`{ isActive }`) |
| `GET` `POST` | `/coupons` | List / create |
| `PUT` `DELETE` | `/coupons/:id` | Update / delete |
| `GET` | `/reviews` | List (`status=pending\|approved`, `page, limit`) |
| `PATCH` `DELETE` | `/reviews/:id` | Moderate (`{ isApproved }`) / delete |
| `GET` | `/messages` | Contact inbox (`status=unread`, `page, limit`) + `unreadCount` |
| `PATCH` `DELETE` | `/messages/:id` | Mark read/unread (`{ isRead }`) / delete |
| `GET` | `/subscribers` | Active newsletter subscribers |
| `DELETE` | `/subscribers/:id` | Remove subscriber |
| `PUT` | `/settings` | Update store settings |

---

## Going live (production)

1. **Server env**: set `NODE_ENV=production`, `CLIENT_URL=https://your-storefront-domain`, production `MONGODB_URI`, strong JWT secrets, live Paystack keys, Cloudinary keys and SMTP credentials. In production the server refuses to start without the JWT secrets, cookies are `secure`, and unexpected 500 errors return a generic message.
2. **Build the client**: set `VITE_API_URL` and `VITE_SOCKET_URL` in `client/.env`, then run `npm run build`. Deploy `client/dist` to any static host (Vercel, Netlify, Cloudflare Pages, Nginx). Configure SPA fallback so all routes serve `index.html`.
   - Alternatively, serve `client/dist` from a CDN/Nginx on the same domain and reverse-proxy `/api` and `/socket.io` to the Node server (then you can leave `VITE_API_URL` empty).
3. **Run the API**: deploy `server/` (Render, Railway, Fly.io, a VPS with PM2, etc.) with `npm start`. Ensure WebSockets are enabled on your host/proxy for Socket.IO.
4. **Paystack webhook**: set the webhook URL to `https://<your-api-domain>/api/payments/webhook` (or your storefront domain + `/api/payments/webhook` if proxied). Keep test and live webhook settings separate.
5. **Atlas**: allowlist your server's IP (or use VPC peering/private endpoint), enable backups and use a least-privilege database user.
6. **Seed once** against the production database if desired (`npm run seed`), or only create the admin (`npm --prefix server run create-admin`) and add products from the admin studio. Set a strong `ADMIN_PASSWORD` in `server/.env` before creating the admin; to change it later, update `ADMIN_PASSWORD` and run `npm --prefix server run create-admin` again.

### Deploying on Render (backend + frontend)

This repository contains both apps; create **two Render services from the same GitHub repo**.

**1. MongoDB Atlas — allow Render's IPs first** (otherwise the API crashes on boot with *"Could not connect to any servers in your MongoDB Atlas cluster"*):
- Atlas → **Network Access** → **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)**. Render's outbound IPs change between deploys/instances, so a single fixed IP is not reliable on Render's free/starter plans. Use a strong, unique database user password.

**2. Backend — Web Service**
| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |

Environment variables:
`NODE_ENV=production`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (long random strings), `CLIENT_URL=https://<your-frontend>.onrender.com`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, plus optional SMTP vars. Render sets `PORT` automatically. Click **Manual Deploy → Deploy latest commit**, then verify `https://<your-backend>.onrender.com/api/health`.

**3. Frontend — Static Site**
| Setting | Value |
|---|---|
| Root Directory | `client` |
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |

Environment variables:
`VITE_API_URL=https://<your-backend>.onrender.com/api`, `VITE_SOCKET_URL=https://<your-backend>.onrender.com`. `client/public/_redirects` is included so client-side routes (`/admin`, `/shop`, `/product/...`) load correctly on Render. Rebuild after changing these variables.

**4. Finish**
- Paystack Dashboard → Webhook URL: `https://<your-backend>.onrender.com/api/payments/webhook` (and set your frontend callback URL under Paystack settings).
- Run `npm --prefix server run create-admin` locally against the production `MONGODB_URI` once to create/sync the admin account, then sign in at `https://<your-frontend>.onrender.com/admin`.
- Render's free plan sleeps idle services; the first request after inactivity can take ~30–60 seconds to wake up.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Could not connect to any servers in your MongoDB Atlas cluster` on Render | Render's outbound IP isn't whitelisted. In Atlas → **Network Access**, add `0.0.0.0/0` (Allow Access from Anywhere), confirm `MONGODB_URI` on Render, then **Manual Deploy → Deploy latest commit**. |
| Admin login works locally but fails on the deployed frontend | `CLIENT_URL` on the backend must exactly match the frontend URL (e.g. `https://glamore.onrender.com`), and `VITE_API_URL` on the frontend must be `https://<backend>.onrender.com/api`. Redeploy after changing env vars. |
| `Missing required environment variable: JWT_ACCESS_SECRET` | You are running with `NODE_ENV=production` without secrets. Add both JWT secrets to `server/.env`. |
| `⚠ MONGODB_URI is not set` | Copy `server/.env.example` to `server/.env` and add your Atlas connection string. |
| Atlas connection timeout (`Could not connect to any servers…`) | Add your current IP under Atlas **Network Access**; check the password is URL-encoded if it contains special characters. |
| Checkout fails with "Online payments are not configured yet" | Add a valid `PAYSTACK_SECRET_KEY` and restart the server. |
| Image upload returns "Image uploads are not configured yet" / Cloudinary errors | Fill `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `server/.env` and restart. |
| Payment succeeds on Paystack but the order stays "Awaiting payment" | The callback verification runs when the customer returns to `/payment/callback`; check server logs for verify errors. Configure the webhook as a reliable backup. |
| Webhook returns 401 | The signature is computed with the wrong secret (test vs live key mismatch) or a proxy altered the raw body. The route must receive the unmodified body — it is registered before `express.json()` in `server/src/app.js`. |
| Admin login redirects back to the storefront | Only accounts with `role: "admin"` can access `/admin`. Run `npm run seed` or `npm --prefix server run create-admin` with `ADMIN_EMAIL`. |
| "Invalid email or password" for the admin after editing `server/.env` | Changing `ADMIN_PASSWORD` in `.env` does not touch the database by itself. Run `npm --prefix server run create-admin` to sync the stored admin password with `server/.env`, then sign in with the new password. |
| `npm.ps1 cannot be loaded` (Windows PowerShell) | Use `npm.cmd` instead of `npm` (e.g. `npm.cmd run dev`), or run commands from Command Prompt. |
| Emails not arriving | SMTP is optional; without it emails are logged to the console. Configure SMTP for real delivery. |
| Port 5000 already in use | Change `PORT` in `server/.env` and update the proxy target in `client/vite.config.js` for development. |

---

Built with care for GLAMORE — **Your Style. Your Beauty. Your Confidence.**
