# QueueLess — Architecture & Design

## Product architecture

QueueLess is a responsive React single-page application for discovering service locations, booking digital queue tokens, tracking wait position, operating counter queues, and reviewing service analytics. The current experience is a realistic interactive demo: seeded queue data is stored in browser localStorage and updated in-session; a repository interface isolates persistence from UI and includes an optional Supabase adapter. Supabase configuration uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; the included SQL schema is a starting point only, and production authorization/RLS policies must be reviewed before deployment. No real customer data is sent to an external service in the unconfigured demo.

The WebDev project has a managed MySQL database available to a server runtime, but the browser-only prototype does not connect to it or create tables. This keeps demo persistence separate from the shared managed database. React + TypeScript + Vite + Tailwind form the client stack; Recharts renders responsive operational analytics. Queue transitions and timing calculations live in `src/lib/queue.ts` and are covered with Vitest unit tests. The dev server is declared through WebDev runtime configuration and listens on port 3000. Production uses a Node 22 container to serve the compiled SPA; `server.mjs` handles static assets, client-route fallback, and `/health` readiness.

### Data flow

`App` owns a `QueueRepository` and normalized `QueueState` (locations, counters, tokens, and activity). Components receive data and intent callbacks. Queue mutation helpers are pure functions. `LocalQueueRepository` persists the prototype to localStorage; `SupabaseQueueRepository` is selected only when both public Supabase variables are configured, persists one JSON snapshot and subscribes to Supabase Realtime. Errors are surfaced to the app console and fall back to local demo persistence. The repository contract can be replaced by an authenticated API/server implementation without changing queue components.

## Design system

### Design Movement

Bright operations cockpit: the confidence and information density of a premium B2B SaaS console, softened by generous editorial whitespace and friendly public-service language.

### Core Principles

1. Make the next useful action obvious, whether that is booking, checking a position, or serving the next person.
2. Show queue state as understandable time and progress, not raw operational jargon.
3. Keep live information calm and legible; reserve saturated blue and green for meaningful emphasis.
4. Make the same core flows comfortable on a phone, a service desk, or a large monitor.

### Color Philosophy

A warm near-white canvas and ink-blue typography make long sessions feel light and dependable. QueueLess blue is the ownable action color; mint marks active/healthy service, amber signals rising waits, and coral is reserved for cancellation or exception states. Soft blue-gray borders and tinted surfaces create hierarchy without heavy shadows.

### Layout Paradigm

A public-facing editorial landing page leads into a dense but breathable, fixed-rail operations workspace. Overview content uses an asymmetric wide analytics column and a narrower live-queue rail; the locations and token views favor full-width service cards and timeline rows. On narrow screens, the rail becomes a compact top bar and queue cards stack into a single readable column.

### Signature Elements

- A linked-loop queue mark: two rounded, interlocking ticket lanes forming a forward-moving Q.
- Small live-status pills with a subtle breathing dot, always paired with a written status.
- Wait-time cards with a slim blue progress signal and clear numeric minutes.

### Interaction Philosophy

Every card or action makes its affordance explicit. Bookings confirm with a printable-style digital pass; admin actions update counters and tracked positions immediately. Destructive cancellation is visually separated and can be undone via a follow-up toast action where practical. Controls remain large and labeled on touch screens.

### Animation

Use short 160–240ms ease-out transitions for cards, menus, and modals. Queue transitions slide/fade only a few pixels; live dots use a restrained 1.8s pulse. Respect `prefers-reduced-motion`, avoid parallax, and keep metric updates calm rather than flashing.

### Typography System

Use Manrope for display headings and DM Sans for interface copy, loaded with robust system fallbacks. Headlines are compact and confident, metric values are tabular and bold, and supporting text stays at a comfortable 14–16px with 1.5 line-height. Muted copy retains strong contrast.

### Brand Essence

QueueLess gives everyday visitors their time back by making service queues visible and bookable before they arrive. Personality: clear, reassuring, capable.

### Brand Voice

Headlines and CTAs are direct, human, and time-aware; status labels are factual and never promise exact outcomes. Example lines: “Stop waiting blindly. Know before you go.” “You’re 3 places away — take a breath, we’ll keep your place.”

### Wordmark & Logo

A custom interlocking-lane Q mark sits before a two-weight QueueLess wordmark. The compact mark also works as the app icon; use the royal-blue loop on white with a tiny mint status dot.

### Signature Brand Color

QueueLess blue: `#315EF7` — a crisp, vivid royal blue that reads as trustworthy action rather than institutional navy.
