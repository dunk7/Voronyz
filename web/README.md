This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy on Netlify

This project is configured for Netlify deployment. The `netlify.toml` file in the repository root tells Netlify to build from the `web/` folder.

### Environment Variables (Optional for Testing)

For **production deployment**, set these environment variables in your Netlify dashboard:

- `DATABASE_URL`: PostgreSQL connection string (required for production). If you use a pooler/pgBouncer URL, that’s fine for runtime.
- `DIRECT_DATABASE_URL`: Direct (non-pooler) PostgreSQL connection string (recommended). Prisma will use this for migrations/DDL.
- `STRIPE_SECRET_KEY`: Your Stripe secret key for payments
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signing secret (required for reliable order persistence)
- `GOOGLE_MAPS_API_KEY` (recommended): Server-side Google Places API (New) key used for checkout address suggestions. Also used for typed/manual-address USPS-style checks via the Address Validation API (`enableUspsCass`) — enable **Address Validation API** on the same Google Cloud project when possible. Customers can still enter a complete address manually (or confirm an unrecognized one as typed) when lookup misses.
- `USPS_CLIENT_ID` / `USPS_CLIENT_SECRET` (optional): Official USPS Addresses 3.0 OAuth credentials. When set, typed/manual addresses are validated against USPS (same database Pirate Ship uses) and standardized with ZIP+4. Unrecognized complete addresses can still be confirmed as typed at checkout.
- `ADDRESS_SIGNING_SECRET` (optional): Secret used to sign verified shipping addresses. Defaults to `STRIPE_SECRET_KEY`.

- `NEXT_PUBLIC_SITE_URL`: Your site's base URL (use `https://voronyz.com` in production) for metadata and redirects
- `GOOGLE_SITE_VERIFICATION` (or `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`): Google Search Console HTML-tag **content** token only (not the full `<meta>` tag). When set, the root layout emits `google-site-verification`. Leave unset until you have the token from Search Console.
- `AUTH_STUB_ENABLED`: Set to "false" to disable demo auth (enabled by default)
- `ORDERS_ADMIN_PASSWORD`: Password for the private `/orders` admin page (server-only; never use `NEXT_PUBLIC_`). Required to view and manage orders at `https://voronyz.com/orders`.
- `ORDER_INGEST_SECRET`: Shared secret for `POST /api/orders/ingest` (marketplace connectors). When unset, the ingest endpoint returns **503** (no-op). Never use `NEXT_PUBLIC_`.

### SEO / Google Merchant

Public discovery endpoints (production):

- Sitemap: `https://voronyz.com/sitemap.xml`
- Robots: `https://voronyz.com/robots.txt` (allows crawling; points at the sitemap)
- Google Merchant Center product feed (RSS 2.0 + `g:` namespace from the live catalog):
  - `https://voronyz.com/feed/google.xml` (primary)
  - `https://voronyz.com/feed.xml`
  - `https://voronyz.com/google-merchant.xml`

### Marketplace order ingest

External marketplaces (Etsy, eBay, Amazon, TikTok Shop, Depop, Poshmark, Grailed, Instagram/Facebook, other) can push paid orders into `/orders` via:

`POST /api/orders/ingest`

**Auth** (pick one):

- `Authorization: Bearer <ORDER_INGEST_SECRET>`
- `X-Voronyz-Ingest-Signature: sha256=<hmac-sha256-hex-of-raw-body>` (HMAC key = `ORDER_INGEST_SECRET`)

**Idempotency:** upserts on `(source, externalOrderId)`. Re-posts update the same order.

**Example payload:**

```json
{
  "source": "etsy",
  "externalOrderId": "1234567890",
  "amountPaidCents": 7500,
  "marketplaceFeeCents": 500,
  "netCents": 7000,
  "currency": "usd",
  "status": "paid",
  "buyerName": "Jane Doe",
  "buyer": { "name": "Jane Doe", "email": "jane@example.com" },
  "shipping": {
    "name": "Jane Doe",
    "address": {
      "line1": "1 Main St",
      "city": "Austin",
      "state": "TX",
      "postal_code": "78701",
      "country": "US"
    }
  },
  "items": [
    {
      "product": "V3 Slides",
      "sizeLabel": "M11",
      "color": "black",
      "quantity": 1,
      "amountCents": 7500
    }
  ],
  "notes": "Optional fulfillment note"
}
```

- `source`: marketplace slug (`etsy`, `ebay`, `amazon`, `tiktok`, `depop`, `poshmark`, `grailed`, `instagram`, `facebook`, `other`, …). Site checkouts stay `voronyz.com` and are **not** created through this endpoint.
- `amountPaidCents`: what the buyer paid (order is stored as **paid** with this total).
- `status`: `paid` (default), or `shipped` / `completed` (maps to completed in `/orders`).
- Manual entry: use **Add marketplace order** on `/orders` (same admin password). That path does not need `ORDER_INGEST_SECRET`.

### Testing Without Environment Variables

For **testing/demo purposes**, you can deploy without any environment variables:
- ✅ Authentication works with demo mode (enabled by default)
- ✅ Sample products are included
- ✅ Cart functionality works with localStorage persistence
- ✅ Checkout redirects to success page
- ✅ All core features work client-side

### Database Setup

This project uses PostgreSQL. For Netlify deployment:

1. Use a cloud PostgreSQL service like Supabase, Neon, or Railway
2. In **Netlify** → Site settings → Environment variables, set:
   - `DATABASE_URL` — pooler/runtime connection string
   - `DIRECT_DATABASE_URL` — direct (non-pooler) connection string for migrations (recommended on Supabase)
3. Each Netlify deploy runs `prisma migrate deploy` automatically before the build

You can also run migrations manually with `cd web && npm run db:migrate`, or use the GitHub Actions workflow if you add the same URLs as repository secrets.

### Build Settings

The `netlify.toml` file in the repository root configures the build settings automatically:
- **Base directory**: `web/` (where the Next.js app is located)
- **Build command**: `npm run build`
- **Publish directory**: `.next`
