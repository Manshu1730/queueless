# QueueLess Requirements

## Purpose and audience
QueueLess is a smart queue-management platform that helps visitors at colleges, hospitals, banks, and government offices check waiting times, reserve digital tokens, track queue position, and avoid unnecessary waiting. The product tagline is “Stop Waiting Blindly. Know Before You Go.”

## Experience
- Deliver a modern, responsive public landing page and an operations dashboard in a clean blue-and-white premium SaaS style.
- Make the prototype visually polished and presentation-ready, with professional typography, subtle motion, and a mobile-friendly layout.
- Provide realistic demo data and visible live/simulation status; do not imply demo queue estimates are guarantees.

## Queue workflows
- Show multiple participating locations and service counters with current queue state, estimated wait, service category, and availability.
- Let visitors browse/search/filter locations, select a counter, and book a digital token.
- Show the token number, current position, estimated wait, counter, and progress in a user token dashboard.
- Provide an admin workspace with multiple counters and functional actions to call the next waiting token, complete a called token, cancel a token, and pause/reopen a counter.
- Update shared in-app state immediately so booking, tracking, admin operations, and analytics stay consistent.

## Analytics
- Show interactive operational analytics, including daily/weekly/monthly trends and peak-hour statistics.
- Derive queue totals and counter status from the same queue state used by booking and admin workflows.

## Architecture and demo boundaries
- Use React and Tailwind CSS.
- Keep persistence behind a repository boundary. Persist demo state in localStorage by default and include a Supabase-ready optional adapter/schema. No Supabase credentials are assumed or bundled.
- Do not write to the project's shared managed database for this client-side demo.
- Provide realistic seed data and targeted tests for queue position, waiting-time calculation, and token status transitions.
