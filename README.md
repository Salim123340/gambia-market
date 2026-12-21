# Gambia Market

Gambia Market is a Next.js marketplace for buyers and sellers in The Gambia. It uses Supabase for phone authentication, profiles, listings, images, comments, reports, commission receipts, and admin moderation.

## Features

- Phone OTP sign-in with Supabase Auth
- Profile management and secure sign-out
- Active listing search, category/city filters, sorting, and listing details
- Listing creation with browser-side image compression and Supabase Storage uploads
- WhatsApp and phone contact actions
- Public questions and answers
- Listing reports
- Seller commission calculator and receipt upload
- Admin review of receipts, listings, and reports
- Row-level security policies and database migrations

## Requirements

- Node.js 20 or newer
- npm
- A Supabase project

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

3. Set the Supabase URL and publishable key in `.env.local`. These values are safe to expose to the browser.

4. Set the payment details shown on `/commission`:

   ```env
   PAYMENT_WAVE_NUMBER=
   PAYMENT_QMONEY_NUMBER=
   PAYMENT_BANK_NAME=
   PAYMENT_BANK_ACCOUNT_NAME=
   PAYMENT_BANK_ACCOUNT_NUMBER=
   ```

5. Apply all SQL migrations in `supabase/migrations/` to the Supabase project in chronological filename order.

6. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Supabase configuration

The migrations create the profiles, roles, categories, cities, listings, comments, reports, commission receipts, storage buckets, policies, triggers, and admin review function.

Before using OTP sign-in, configure a Gambian phone SMS provider in Supabase Auth. The application accepts `+220` followed by seven digits.

The first administrator must be assigned in `public.user_roles` by a trusted database operator. The application does not expose a public path for creating admins.

## Validation

Run:

```bash
npm run lint
npm run build
```

The production build validates the TypeScript project and prerenders supported routes.

## Deployment

Set the environment variables from `.env.example` in the deployment platform, apply the migrations to the production Supabase project, and configure the production URL in Supabase Auth redirect settings.
