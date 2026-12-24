# Easyness — Curated Wearables & Small Business Store (Backend API)

> [!IMPORTANT]
> ## Self-Hosted on a Hostinger VPS (Not Vercel / Render / Managed PaaS)
> **This entire full-stack application (Express 5 + Prisma 7 API & Next.js 16 Frontend) is manually deployed and managed on a dedicated Hostinger Linux VPS — NOT on Render, Railway, Vercel, or any managed PaaS.**
>
> - **Live API Endpoint:** [https://easyness.uplvlai.com/api/v1](https://easyness.uplvlai.com/api/v1)
> - **Live Storefront:** [https://easyness.uplvlai.com](https://easyness.uplvlai.com)
> - **Infrastructure Stack:** Hostinger Ubuntu VPS · **Nginx** Reverse Proxy (same-origin HTTPS routing for `/` and `/api/v1/`) · **PM2** Process Manager (`ecosystem.config.js`) · **Certbot / Let's Encrypt** SSL · **GitHub Actions** SSH CI/CD auto-deployment on push to `main`

**Topic:** Small business store (`Customer`, `Seller`, `Admin`) — Dedicated seller storefronts, shopping cart, dual checkout (**SSLCommerz Sandbox** + **Cash on Delivery**), and live order tracking.

---

## Architecture & Folder Structure
Feature-modular **Express 5 + TypeScript + Prisma 7 (PostgreSQL)** backend:
- `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts` — Normalized schema (`User`, `Category`, `Product`, `CartItem`, `Address`, `Order`, `OrderItem`, `Payment`, `OrderStatusHistory`, `Review`, `Banner`) + multi-shop wearables demo seeder.
- `lib/prisma.ts` — Prisma 7 PostgreSQL adapter client (`@prisma/adapter-pg`).
- `src/app/modules/customer/` — `auth` (Password, 6-digit Email OTP, Google OAuth), `shop` (dedicated `/shop/[slug]` storefronts), `product` (multi-category filter, search, sort, pagination), `cart`, `address`, `order` (SSLCommerz + COD), `orderPayment`, `review`, `statistics`.
- `src/app/modules/authority/` — `users` (admin role/block controls), `category` (global + shop categories), `banner` (homepage hero banners with links).
- `src/app/modules/otp/` & `src/app/lib/otp/` — Nodemailer Email OTP generation, 5-min TTL, rate-limiting (3/min), and single-use verification.
- `src/app/modules/sslCommerz/` — SSLCommerz Sandbox initiation & server-side Validation API check.
- `src/app/modules/upload/` — Cloudflare R2 / AWS S3 upload with Sharp WebP optimization.
- `src/app/middlewares/` — `auth` (`verifyAdmin`, `verifySeller`, `verifyCustomer`) + `globalErrorHandler`.
- `src/shared/` — `catchAsync`, `sendResponse`, `pick`, `seedPrimaryData`.

---

## Security & Server-Enforced Business Rules
1. **Live Role & Block Enforcement:** `auth(...roles)` verifies the JWT signature and checks the user's live `status` and `role` in PostgreSQL, so blocking a user or changing their role takes effect immediately — even with an active token.
2. **Strict Role Separation:** Customer accounts (`/register`) and Seller shop accounts (`/open-shop`) are strictly separated; existing customer accounts cannot convert into seller accounts.
3. **Atomic Stock Reservation (Zero Overselling):** Checkout uses conditional `prisma.product.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })` inside a single `prisma.$transaction`, preventing concurrent buyers from overselling stock.
4. **Server-Side Payment Verification & COD Support:**
   - **SSLCommerz:** `/ssl/success` and `/ssl/ipn` callbacks verify `val_id`, transaction ID, and amount against SSLCommerz's `validationserverAPI.php` before marking `Payment` and `Order` as `PAID`.
   - **Cash on Delivery (COD):** Orders proceed through `PENDING -> CONFIRMED -> SHIPPED -> DELIVERED`, automatically marking payment `PAID` upon delivery.
5. **Role-Enforced Order State Machine:**
   - Unpaid online (`SSLCOMMERZ`) orders cannot be confirmed, shipped, or delivered until verified.
   - Customers can only cancel their own `PENDING` orders.
   - Sellers can only fulfill orders containing their own products.
   - Cancelling an order atomically restores reserved inventory.
6. **Ownership Enforcement:** Sellers can only edit or delete products and categories they own (`sellerId === req.user.userId`).
7. **Verified-Buyer Reviews:** Only customers with a `DELIVERED` order containing the product can publish a review.

---

## Where We Store Tokens & Why
JWT access (`30m`) and refresh (`7d`) tokens are issued via `res.cookie(..., { httpOnly: true, secure: isProd, sameSite })`. This protects tokens from client-side JavaScript XSS attacks while enabling seamless server-side verification in Next.js `proxy.ts` and automatic refresh-token rotation via `/api/v1/auth/refresh-token`.

---

## Getting Started Locally
```bash
pnpm install
cp .env.example .env
# Fill in DATABASE_URL, JWT secrets, SMTP/EMAIL credentials (for OTP), SSLCommerz sandbox keys, and optional Google/R2 keys
pnpm run prisma:push
pnpm run seed
pnpm dev
```

Seeded accounts (`Password123!`):
- **Admin:** `admin@easyness.store`
- **Seller:** `seller@easyness.store` *(plus 4 additional seeded shop owners with 5 shops & 100+ wearables)*
- **Customer:** `customer@easyness.store`
