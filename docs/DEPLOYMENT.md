# Deployment Guide — ZISTEA

## Architecture

Three independent applications, deployed separately:

| Project | Source directory | URL role | Local port |
| --- | --- | --- | --- |
| ZISTEA D2C | `01-zistea-d2c/` | Customer website | 3000 |
| ZISTEA Admin | `02-zistea-admin/` | Owner/admin + staff portal | 3001 |
| Shared API | `shared-api/` | Reservation backend + database | 4000 |

See `ARCHITECTURE.md` for the request flow and API ownership.

## Local (verified workflow)

```bash
npm install --prefix shared-api
npm install --prefix 01-zistea-d2c
npm install --prefix 02-zistea-admin
# copy each .env.example to .env.local; use the same session secret in
# shared-api and 02-zistea-admin
npm run dev:api
npm run dev:d2c
npm run dev:admin
```

| Surface | Local URL |
| --- | --- |
| Customer website | http://localhost:3000 |
| My Booking | http://localhost:3000/my-booking |
| Admin dashboard | http://localhost:3001/admin |
| Staff console | http://localhost:3001/staff |
| Shared API health | http://localhost:4000/api/health |

`npm run build:all` and `npm run test:integration` verify all three applications together.

## Going live

### 1. Hosting
- Node.js **22.5+** runtime for all three projects (Vercel, Railway, Render, VPS or Docker).
- Each project has its own `vercel.json` and `package.json`; no project imports another project's source.
- Set `NEXT_PUBLIC_SITE_URL=https://<customer-domain>` in the D2C and Admin projects.
- Set `ZISTEA_API_URL=https://<api-domain>` in both frontends.
- Set a strong `ZISTEA_SESSION_SECRET` in **both** `shared-api` and `02-zistea-admin` (same value).
- Set a strong single console password in `shared-api` (`ZISTEA_ADMIN_PASSWORD`; the default is `technavira`) and `ZISTEA_DEMO_DATA=false` for a fresh database. The admin/staff login page asks for this password only. Two wrong attempts lock the caller out for one minute.
- Keep the existing `shared-api/data/zistea.db` to preserve bookings.

> SQLite on a serverless `/tmp` filesystem is ephemeral. For multiple instances, use a hosted SQL provider in `shared-api/src/lib/db.ts` with the same schema/services. A single persistent Node server can use the bundled SQLite file directly.

### 2. Cron (required for time-based rules)
Call `GET https://<api-domain>/api/cron` every minute with `Authorization: Bearer <ZISTEA_CRON_SECRET>`. This drives payment-hold expiry, no-show release, exit reminders and WhatsApp dispatch.

### 3. Payments
Customer booking: UPI deep link/QR → customer submits UTR → staff verifies in Admin → Payments. Automatic verification requires `RAZORPAY_WEBHOOK_SECRET` on `shared-api` and a webhook pointed at `https://<api-domain>/api/webhooks/razorpay`.

### 4. WhatsApp
Default: notifications are stored as `scheduled` and the UI offers a click-to-chat link. Automatic delivery requires `ZISTEA_WHATSAPP_MODE=cloud` plus Meta credentials on `shared-api` and an active cron job.

### 5. DNS / separate hostnames
Point e.g. `zistea.example`, `admin.zistea.example` and `api.zistea.example` at the three deployments. The `portals/` rewrites from the old single-app layout are obsolete — the admin portal is now its own deployment.
