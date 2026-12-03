# ZISTEA — table reservation ecosystem

Three independent, independently deployable applications that work together through one shared reservation API and database:

| Directory | Application | Port (local) | Contains |
| --- | --- | --- | --- |
| `01-zistea-d2c/` | **ZISTEA D2C** — customer website | 3000 | Landing page, brand story, gallery, FAQs, reservation form, My Booking, responsive layouts and all customer-facing animations. No admin code, no database access. |
| `02-zistea-admin/` | **ZISTEA Admin** — internal portal | 3001 | Owner/admin and staff dashboards, reservations, approvals/status changes, five tables, payments, refunds, customers, notifications, logs and settings. No public site pages. |
| `shared-api/` | **Shared backend** | 4000 | All API routes, domain services (pricing, availability, booking lifecycle), session authentication and the SQLite database. The single source of business logic. |

Browser requests stay same-origin: each frontend proxies `/api/*` to the shared API through `src/app/api/[...path]/route.ts`, forwarding cookies and `Set-Cookie`. This keeps admin authentication httpOnly and avoids exposing the backend URL or any credentials in client bundles.

## Quick start

Requires **Node 22.5+** (uses built-in `node:sqlite`).

```bash
# 1. Install each application's own dependencies
npm install --prefix shared-api
npm install --prefix 01-zistea-d2c
npm install --prefix 02-zistea-admin

# 2. Configure environments (copy each .env.example to .env.local)
cp shared-api/.env.example shared-api/.env.local
cp 01-zistea-d2c/.env.example 01-zistea-d2c/.env.local
cp 02-zistea-admin/.env.example 02-zistea-admin/.env.local
# Use the SAME ZISTEA_SESSION_SECRET in shared-api and 02-zistea-admin.
# Point ZISTEA_API_URL at the API in both frontends (default http://localhost:4000).

# 3. Run (three terminals, or use the root helper scripts)
npm run dev:api     # http://localhost:4000/api/health
npm run dev:d2c     # http://localhost:3000
npm run dev:admin   # http://localhost:3001/admin/login
```

The existing database file is preserved at `shared-api/data/zistea.db` (WAL sidecar files included). All existing reservation records remain intact.

## Admin sign-in

The admin and staff portals use a **password-only** login (no email or username). Set `ZISTEA_ADMIN_PASSWORD` on `shared-api` (default: `technavira`). After two incorrect passwords from the same client, that client is locked out for **one minute** — including correct attempts during the lockout. Attempts are recorded in SQLite (`auth_attempts`), so the rule survives restarts; the login screen shows a live countdown. Admin and staff sessions keep their separate roles through the `portal` field sent by each login page.

## Verification

```bash
npm run typecheck:all              # type-check all three codebases
npm test                           # domain unit tests (shared API)
npm run build:all                  # production builds
npm run test:integration           # full workflow, all three apps running
```

`test:integration` checks: landing-page cleanup, absence of admin routes on D2C, both proxies, a customer booking, admin login, the new booking appearing in the admin portal, an admin status change, and that change appearing in the customer lookup.

## Deployment

Deploy each directory as its own project (e.g. three Vercel projects) with its own `vercel.json`, dependencies and build command:

- `shared-api` → set `ZISTEA_SESSION_SECRET`, admin credentials, cron secret, payment/WhatsApp credentials as needed. Point the cron job at `https://<api>/api/cron` and the Razorpay webhook at `https://<api>/api/webhooks/razorpay`.
- `01-zistea-d2c` → set `ZISTEA_API_URL=https://<api>` and `NEXT_PUBLIC_SITE_URL=https://<customer-domain>`.
- `02-zistea-admin` → set `ZISTEA_API_URL=https://<api>`, the **same** `ZISTEA_SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL=https://<customer-domain>`.

> SQLite on a serverless `/tmp` filesystem does not persist between invocations. For multi-instance or serverless production hosting, migrate `shared-api/src/lib/db.ts` to a hosted SQL provider while keeping the same schema and service interfaces. On a single persistent Node server, the bundled `data/zistea.db` works as-is.

## Landing page

The customer landing page contains: cinematic hero, marquee, our story, the experience, gallery, FAQs, contact and closing CTA. Pricing is presented in the reservation flow (where the live rate is calculated), not as a separate landing-page section. Admin/staff links are no longer exposed on the public site.

See `docs/ARCHITECTURE.md` for the separation map and `docs/DEPLOYMENT.md` for production notes.
