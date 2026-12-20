# QNova

QNova lets visitors reserve queue tokens, track their position, and see service progress. Staff can call, skip, start, complete, and cancel tokens across multiple counters. The interface keeps the original React/Tailwind app and persists a demo queue locally by default.

## Run locally

Requirements: Node.js 20+ and pnpm 11.

```bash
pnpm install
pnpm dev
```

The Vite server listens on port 3000. Run the available checks with:

```bash
pnpm exec tsc --noEmit
pnpm test
pnpm build
```

## Try the H-141 demo

1. Open **Live demo mode** in the workspace navigation and choose **Reset demo**.
2. Confirm H-141 is at AIIMS Gorakhpur (Demo), General Consultation, position 5, with four people ahead and a 20-minute estimate.
3. Open **Customer view** to inspect the QR pass and token state. Open **Admin console** to manage the queue.
4. Use **Call next** and **Complete** in FIFO order to advance H-137 through H-140, then call H-141.
5. Scan H-141’s QR or enter its QR payload in the scanner. Check-in is allowed only after the token has been called. Complete the service and inspect live analytics.
6. Use **Reset demo** to restore the scenario.

The local demo is stored in this browser's localStorage. A second tab in the same browser receives storage updates. It is a controlled sample dataset and does not represent production traffic.

## QR behavior and limits

Visitor bookings generate an opaque token reference and random proof. The QR is available in My tokens and can be downloaded as SVG. The staff scanner supports a camera when the browser allows camera access and a manual payload field. The demo rejects missing or incorrect proofs, expired passes, non-called tokens, and previously validated passes.

In browser-demo mode, these checks run in the client and are suitable only for demonstrating the workflow. They do not protect a real queue from a modified browser. Supabase mode validates check-in in an atomic database function and requires a signed-in staff account.

## Roles and permissions

The browser demo provides Visitor, Staff, and Admin role simulations so judges can exercise distinct navigation and queue-operation affordances. This selector is only a UI demo and is not an authorization boundary. In configured Supabase mode, the `queue_staff` membership role is authoritative: `staff` and `admin` may access the shared queue snapshot and queue RPCs; `visitor` cannot read or mutate the shared snapshot. The current adapter does not implement independent visitor accounts, visitor-owned token isolation, or institution-level admin settings. Do not use it for customer personal data or claim production multi-role coverage until a customer-scoped backend is added and tested.

## Supabase setup

This is an optional external Supabase adapter. No project URL, anon key, credentials, or service-role key are included. A real project is required before shared persistence, authentication, RLS, or Realtime can be exercised.

1. In Supabase, enable Email/Password Authentication and create a staff user.
2. Apply [`supabase/migrations/202612180001_queue_security.sql`](supabase/migrations/202612180001_queue_security.sql) using the SQL Editor as a project owner. It creates `queue_staff`, a staff-only queue snapshot, revision-checked write and QR check-in functions, RLS, and Realtime publication setup.
3. Grant the staff user access from the SQL Editor. Replace the UUID with that user's `auth.users.id`:

   ```sql
   insert into public.queue_staff(user_id, role)
   values ('00000000-0000-0000-0000-000000000000', 'admin');
   ```

4. Copy `.env.example` to `.env.local` and set:

   ```dotenv
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

   The anon key is intended for a browser client. Never put a `service_role` key in a `VITE_` variable.
5. Restart Vite and sign in with the staff email/password. Staff membership is required before any queue data is loaded.

The migration deliberately limits this snapshot adapter to authenticated staff accounts because one JSON snapshot contains customer names and the entire queue. It is not a public customer API or multi-tenant design. The queue is seeded with sample records on first use. Do not place real customer information in the demo project. Production customer accounts, tenant isolation, production data retention, SMS/WhatsApp delivery, and independent customer-only token access are not implemented.

## Testing and verification

Automated tests cover queue position and ETA, sequential booking, one active service per counter, FIFO calling/completion, terminal-state protection, QR proof/expiry/replay checks, and the H-141 reset scenario. The browser UI and Supabase SQL migration require environment-specific testing. The SQL migration has not been applied to a configured Supabase project in this workspace, and camera permission/hardware behavior has not been validated on a physical device.

See `architecture.md` for the data-flow boundaries and `requirements.md` for implemented product behavior.
