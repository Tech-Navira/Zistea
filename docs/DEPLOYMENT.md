# Deployment Guide — ZISTEA

## Local (verified)

```bash
npm install
npm run build
npm start
```

| Surface | Local URL |
| --- | --- |
| Customer website | http://localhost:3000 |
| My Booking | http://localhost:3000/my-booking |
| Admin dashboard | http://localhost:3000/admin |
| Staff console | http://localhost:3000/staff |

These are the URLs that were actually built and verified. **No public URLs are claimed** because no hosting account, domain, or third-party credentials were supplied.

---

## Going live — what is required

### 1. Hosting (customer + admin + staff on one Next.js deployment)
- A Node.js **22.5+** runtime (Vercel, Railway, Render, VPS or Docker).
- A domain and TLS certificate.
- Set `NEXT_PUBLIC_SITE_URL=https://your-domain.example`.
- Set a strong `ZISTEA_SESSION_SECRET` (`openssl rand -hex 32`).
- Replace the seeded demo account passwords:
  - Insert your own rows into `admins` (scrypt hash format: `scrypt$salt$hexhash`), or
  - Add an admin-management screen and delete the seeded accounts.
- Set `ZISTEA_DEMO_DATA=false` on a fresh database if you do not want demo reservations.

> If you deploy multiple server instances, replace the local SQLite file with a shared database (see `FIREBASE_MIGRATION.md`, or use Postgres with the same transaction pattern). SQLite on a single persistent volume is fine for one instance.

### 2. Cron (required for time-based rules)
Call `GET /api/cron` every minute with `Authorization: Bearer <ZISTEA_CRON_SECRET>`.
- Vercel Cron: add `vercel.json` with a cron schedule pointing to `/api/cron`.
- VPS: crontab `* * * * * curl -H "Authorization: Bearer ..." https://domain/api/cron`.

This drives: payment-hold expiry, automatic no-show release, 20-minute exit reminders and (when enabled) WhatsApp dispatch.

### 3. Payments
- **Current verified flow:** customer pays via the generated UPI deep link/QR, enters UTR, staff verifies in Admin → Payments. A booking is confirmed only on verification.
- **Automatic verification:** create a Razorpay account, set `RAZORPAY_WEBHOOK_SECRET`, and point the webhook at `POST /api/webhooks/razorpay`. The endpoint verifies the HMAC signature before updating any record. Wire your order creation flow to store the provider order/payment id in `payments.reference`. Test with Razorpay test-mode webhooks before enabling live mode.

### 4. WhatsApp
- **Development / current default:** notifications are stored as `scheduled`, and the UI offers an honest `wa.me` click-to-chat link. Nothing is sent automatically.
- **Automatic delivery:** create a Meta Business app, get a access token and phone number ID, approve the templates (`booking_confirmation`, `exit_reminder`, `payment_verified`, `cancellation`), set `ZISTEA_WHATSAPP_MODE=cloud` plus credentials, and let cron dispatch them. Delivery status and errors are written to `whatsapp_notifications`.

### 5. Content
- Replace the Unsplash demo gallery images with licensed ZISTEA photography.
- Confirm business hours, address, UPI ID and WhatsApp number in Admin → Settings.

---

## Separate URLs for the three portals

One deployment serves all three surfaces at distinct paths (recommended and already implemented):

```
https://your-domain.example/          customer
https://your-domain.example/admin     owner/admin
https://your-domain.example/staff     staff
```

If the client insists on three separate hostnames, deploy the same build three times and use edge redirects or host-based rewrites:
- `zistea.example` → `/`
- `admin.zistea.example` → `/admin`
- `staff.zistea.example` → `/staff`

Keep a single shared database and session secret across all deployments. This has **not** been configured because no DNS/hosting access was provided.
