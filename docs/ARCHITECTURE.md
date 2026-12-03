# ZISTEA architecture — codebase separation

## Applications

| Codebase | Framework | Responsibilities | Must not contain |
| --- | --- | --- | --- |
| `01-zistea-d2c/` | Next.js 15 App Router | `/`, `/reserve`, `/my-booking`; `components/customer`, `components/cinematic`; public brand copy, gallery, animations, reservation form and booking lookup | Admin/staff pages, admin navigation links, database code, admin credentials |
| `02-zistea-admin/` | Next.js 15 App Router | `/admin`, `/admin/login`, `/admin/[section]`, `/staff`, `/staff/login`, `/staff/[section]`; `components/dashboard`; session verification for route guards | Customer pages, public marketing content, database code |
| `shared-api/` | Next.js 15 (API routes) | All `/api/*` route handlers, `src/lib/db.ts`, `auth.ts`, `reservation-service.ts`, `availability.ts`, `pricing.ts`, `upi.ts`, `whatsapp.ts`, `time.ts`, `types.ts`, SQLite data | Frontend pages or components |

Each codebase has its own `package.json`, dependency set, `tsconfig.json`, `next.config.mjs`, `.env.example`, `vercel.json` and `.gitignore`. They are deployed independently.

## Request flow

```
Browser (D2C or Admin)
   │  same-origin fetch("/api/...")
   ▼
Frontend catch-all proxy  src/app/api/[...path]/route.ts
   │  forwards method, body, query, Cookie header
   │  ZISTEA_API_URL (server-side env only)
   ▼
shared-api  /api/<route>
   │  requireRole()/currentUser() from signed zistea_session cookie
   ▼
domain services ──► shared SQLite database (shared-api/data/zistea.db)
```

The proxy copies upstream `Set-Cookie` headers back to the browser. The admin app therefore receives the httpOnly session cookie on its own domain; its server layouts verify the signature with the shared `ZISTEA_SESSION_SECRET` — no direct DB access is needed for guards.

## Public vs protected API surface (all in `shared-api`)

- **Public:** `/api/availability`, `/api/pricing`, `/api/public/settings`, `/api/payment/qr`, `/api/reservations` (POST), `/api/reservations/lookup`, `/api/reservations/cancel`, `/api/reservations/[id]/utr`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/health`.
- **Authenticated (owner/admin/staff):** `/api/admin` (GET/PUT/POST), `/api/reservations` (GET), `/api/reservations/[id]` (GET/PATCH), `/api/payments`, `/api/payments/verify`, `/api/notifications`. `view=settings` and `PUT /api/admin` are owner-only; `view=logs` and `/api/refunds` exclude staff.
- **Machine-to-machine:** `/api/cron` (`ZISTEA_CRON_SECRET` bearer), `/api/webhooks/razorpay` (HMAC signature).

Only the public subset is reachable through the D2C app in practice: it has no admin pages, and the protected endpoints still require a valid signed staff/admin session at the API layer.

## Separation decisions

- **One copy of business logic:** pricing, availability, booking lifecycle, refunds, notifications and persistence live only in `shared-api`. The frontends call the API; they never import server services.
- **Data continuity:** the original `data/zistea.db`, `-wal` and `-shm` files were moved to `shared-api/data/`. No schema or record changes were made.
- **Preserved UI:** all original customer and dashboard components were moved verbatim (except the requested landing-page cleanup and admin links pointing back to the customer site, which now use `NEXT_PUBLIC_SITE_URL`).
- **Authentication:** the portal logs in with a single console password (`ZISTEA_ADMIN_PASSWORD`, default `technavira`) and a `portal` field that selects the owner or staff role; no email/username exists in either login UI. Two failed attempts from one client trigger a 60-second lockout stored in the `auth_attempts` SQLite table (durable across restarts and instances). Successful login clears the counter. Sessions remain HMAC-signed httpOnly cookies with a 12-hour TTL; the admin portal validates the cookie locally with the shared secret, and the API remains the authority for all protected operations.
- **Landing page:** the About section no longer contains the two crossed-out phrases or the statistics/information block; the full Pricing section was removed, nav links to `#pricing` were removed, and remaining sections were renumbered.
