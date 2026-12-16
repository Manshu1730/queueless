# QueueLess

A polished interactive queue-management demo: discover live service desks, reserve a token, track your place, manage counters, and explore service analytics.

## Run locally

Use Node.js 20+ and pnpm 11. From the project root, run `pnpm install`, then `pnpm dev`. The development server uses port 3000. Run `pnpm test` for queue-rule tests and `pnpm build` for the production build.

## Demo behavior

Queue data is seeded with four sample institutions and ten service counters. By default, state is kept in this browser's local storage. A small deterministic demo service cycle advances sample tokens automatically; visitor bookings and admin actions update the shared UI immediately.

## Optional Supabase setup

Copy `.env.example` into a local `.env`, supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then apply `supabase/schema.sql`. Add RLS policies that match the deployment's authenticated roles before enabling persistent writes. With no usable Supabase table or policy, the prototype falls back to browser demo storage. No customer credentials or Supabase secrets are included in this repository.

See `architecture.md` and `requirements.md` for the product design and implementation boundaries.
