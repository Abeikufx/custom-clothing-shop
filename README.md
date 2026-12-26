# MARS & CO.

Fashion storefront built with Next.js, React, TypeScript, Supabase and Paystack.

## Requirements

- Node.js 20 or newer
- npm
- A Supabase project
- A Paystack account for payment testing

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create your local environment file:

   ```bash
   copy .env.example .env.local
   ```

   On macOS/Linux use `cp .env.example .env.local`.

3. Fill in `.env.local` with the values from your Supabase project and Paystack.
   Keep all secret keys private. Never commit `.env.local` or expose secret keys
   through variables prefixed with `NEXT_PUBLIC_`.

4. Apply every SQL migration in `supabase/migrations` in timestamp order.
   If you have already applied the migrations, do not re-run them manually
   unless you have confirmed they are safe to reapply.

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Verification

Run these checks before deploying:

```bash
npm run lint
npm run typecheck
npm run build
```

The build needs valid Supabase public environment variables because the app
creates a browser client during rendering. The Paystack verification routes
also need `SUPABASE_SECRET_KEY` and `PAYSTACK_SECRET_KEY` when actually invoked.

## Paystack

Configure the webhook URL in the Paystack dashboard:

`https://YOUR_DOMAIN/api/paystack/webhook`

Use Paystack test credentials and test transactions before switching to live
credentials. Payment status must be confirmed server-side through Paystack
verification/webhooks, not through customer screenshots.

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

Only a trusted project administrator should run this query. Customers must not
be able to change their own role.

## Deployment

Configure the same environment variables in your hosting provider's project
settings. Use production Supabase and Paystack credentials only after the
test-mode checkout flow has passed.
