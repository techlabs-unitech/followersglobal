# Boostly

Next.js + Supabase platform for ordering social growth services: user dashboard, wallet balances, order tracking, provider forwarding with automatic refunds, and an admin panel. The landing page has a light Three.js hero.

Not included yet: online payments (wallet top-ups are added by an admin for now).

## Features

**Users:** email sign up, login and password reset, buy page with live price and link check, orders and balance history, profile, support tickets with replies, price list, updates, guide.

**Admins:** overview stats, orders (status, partial and cancel refunds, retry send, sync with provider), services and platforms (prices, limits, provider IDs), users (balance adjustments, roles), tickets, announcements.

**Security:** Row Level Security everywhere. Balances and orders change only through database functions. Provider IDs, provider errors and internal notes live in admin-only tables.

## Setup

1. Create a Supabase project.
2. SQL Editor: run `supabase/schema.sql`. (Old version, no real data? Run `supabase/reset.sql` first.)
3. Copy `.env.local.example` to `.env.local` and fill it in (see below).
4. `npm install` then `npm run dev`.
5. Sign up, then make yourself admin in the SQL Editor:
   `update profiles set role = 'admin' where email = 'you@example.com';`

## Environment variables

| Variable | Secret? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No | Public key. Safe because Row Level Security protects the data |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | Bypasses Row Level Security. Server only. Used for provider forwarding and status sync |
| `PROVIDER_API_URL`, `PROVIDER_API_KEY` | **Yes** | Your upstream provider (SMM panel API v2). Leave blank for manual fulfilment |
| `CRON_SECRET` | **Yes** | Protects `/api/cron/sync-orders` |

Never prefix a secret with `NEXT_PUBLIC_`. That would publish it to every visitor.

## Provider forwarding and sync

- In Admin → Services, set a **Provider service ID** on each service. Services without one are fulfilled manually.
- New orders are sent to the provider right after they are placed. If sending fails, the order stays Pending and Admin → Orders shows the error with a **Send** button.
- `/api/cron/sync-orders` pulls statuses and applies them. Partial and cancelled orders are refunded automatically, once.
- Scheduling: Vercel Hobby only allows daily crons, so use the included GitHub Actions workflow (`.github/workflows/sync-orders.yml`, every 5 minutes). Add repo secrets `SITE_URL` and `CRON_SECRET`. On Vercel Pro you can use a `crons` entry in `vercel.json` instead. Admin → Orders also has a **Sync with provider** button.

## Deploy on Vercel

1. Import the repo and add all the environment variables above.
2. Supabase → Authentication → URL Configuration: set **Site URL** to your domain and add `https://your-domain/auth/callback` to Redirect URLs.

## Production checklist

- [ ] Custom SMTP in Supabase (the built-in email sender is heavily rate limited)
- [ ] Email confirmation on, minimum password length 8 or more, leaked-password protection on
- [ ] CAPTCHA on sign up (Supabase → Authentication → Attack Protection)
- [ ] Supabase backups (paid plan) and a Vercel region close to your Supabase region
- [ ] Commit `package-lock.json`; never commit `.env.local`
- [ ] Add a Terms, Privacy and Refund policy before taking real payments

## Notes

Services that add followers, likes or views may break the terms of the platforms they target. Review those terms and your payment provider's policies before launch.
