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

## Supabase and payments

Apply the SQL files in `supabase/migrations` in timestamp order before using the
store. Configure Paystack to send webhooks to
`https://<your-domain>/api/paystack/webhook` so payment status is updated even
when customers do not return to the site. Existing paid orders are backfilled
using their creation time because historical payment times are unavailable;
their monthly revenue totals are approximate.

## First admin account

Create the owner account through the storefront, then run this once in the
Supabase SQL Editor, replacing the email with that account's address:

```sql
update public.profiles as profile
set role = 'admin'
from auth.users as auth_user
where profile.id = auth_user.id
  and lower(auth_user.email) = lower('owner@example.com');
```

Run this only as a trusted project administrator; customer accounts must not be
allowed to change their own role.

The store requires positive prices for active products. The product-price
migration hides existing zero-priced listings and prevents them from being
published until an admin sets a positive price.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
