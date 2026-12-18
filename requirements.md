# QueueLess requirements

## Product and preserved experience

QueueLess helps visitors at hospitals, colleges, banks, and public offices understand queue delays and reserve digital tokens. Keep the existing landing page, overview dashboard, location search/filter, My tokens, admin console, analytics, responsive navigation, and blue-and-white brand style.

## Queue operations

- Support multiple locations and service counters.
- Book sequential tokens at open counters; reject bookings at paused counters.
- Derive queue position from the active FIFO line and ETA from people ahead, current service time, and average/observed service duration.
- Support Waiting, Approaching, Called, Serving, Completed, Skipped, and Cancelled states.
- Permit one active called/serving visitor per counter. Admins can call next, start service, complete, skip, cancel, and pause/reopen a counter.
- Recalculate customer positions and estimates from the same shared state after actions.

## QR and notifications

- Generate an opaque token reference with a random proof and expiration for new bookings.
- Show and download a QR pass; validate it in the staff scanner using camera or manual payload.
- Reject invalid, expired, reused, and not-yet-called passes. Browser-demo validation is client-side; configured Supabase mode uses a server-side RPC.
- Store queue-event notifications with timestamps and unread state. Show notification history and optional browser alerts after permission is granted.
- Do not imply SMS or WhatsApp delivery.

## Analytics and demo mode

- Derive totals, active/completed counts, estimated waits, service durations, counter utilization, peak-hour arrivals, category mix, and charts from the current queue data.
- Label the built-in dataset and estimates as demo/sample data.
- Provide a dedicated resettable H-141 scenario: Northstar Medical Center, General Consultation, H-141 at position five, four ahead, about 20 minutes estimated wait, and a unique QR pass.
- Customer, admin, QR scanner, and analytics views must act on the same state.

## Persistence, security and delivery limits

- Default to browser localStorage. Same-browser tabs synchronize through storage events.
- Optional Supabase mode uses authenticated staff accounts, a staff-only shared snapshot, revision-checked mutations, server-side QR replay validation, and Realtime subscriptions.
- The optional adapter is not a production multi-tenant customer API. No project credentials or staff user are provided. Browser demo mode is not a security boundary.
- Keep setup instructions, migration, tests, a judge script, and a clear list of external integrations/limits.
- Do not claim a configured Supabase deployment, camera hardware test, or production readiness without performing those checks.
