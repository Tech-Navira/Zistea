# ZISTEA — Premium Cinematic Table Reservation Ecosystem

> **Taste Beyond Time** · Café & Restaurant · Kakadev, Kanpur, Uttar Pradesh, India

A production-oriented, full-stack reservation platform for ZISTEA. It consists of three distinct surfaces — a cinematic customer website, a secure owner/admin dashboard, and a separate staff operations console — backed by one transactional data layer and a configurable pricing engine.

---

## 1. What is implemented

| Area | Status | Notes |
| --- | --- | --- |
| Cinematic customer home | ✅ | React Three Fiber procedural restaurant scene, GSAP ScrollTrigger storytelling, Framer Motion reveals, mobile + reduced-motion fallback |
| About / Experience / Pricing / Gallery / FAQs / Contact | ✅ | Long-scroll cinematic sections with live pricing data |
| Table reservation wizard | ✅ | Date → time → duration → live availability → table → details → review → UPI advance → confirmation |
| My Booking | ✅ | Booking ID + mobile lookup, refund status, customer-initiated cancellation |
| Pricing engine | ✅ | `₹300` base / `90 min`; `₹150` per additional `30 min`; fully configurable |
| Availability & concurrency | ✅ | `BEGIN IMMEDIATE` SQLite transactions, overlap re-check inside transaction |
| Time-based rules | ✅ | 7-day window, 60-min online cutoff, 30-min grace, no-show release, 20-min exit reminder, payment-hold expiry |
| Payments | ✅ | Exact-amount UPI deep link + QR, manual UTR, admin verification, refund register, Razorpay webhook signature verification scaffold |
| WhatsApp | ✅ (architecture) | Notification records, templates, manual reminder action, click-to-chat. Cloud API sender is implemented but **requires credentials and approved templates** |
| Admin dashboard | ✅ | Overview, analytics, reservations, calendar, tables, payments, refunds, customers, notifications, audit logs, settings |
| Staff console | ✅ | Today's arrivals, instant bookings, arrived/occupied/completed, availability checker, notes, payments |
| Role-based auth | ✅ | scrypt hashes, HMAC-signed httpOnly session cookies, owner/admin/staff guards |
| Responsive + a11y | ✅ | Mobile-first layout, reduced-motion handling, lazy images, semantic labels |
| Tests | ✅ | 8 unit tests (`npm test`), domain smoke test, 43-case HTTP E2E, headless-Chrome desktop/mobile rendering check |

**Honest disclosure:** Real deployment URLs cannot be produced without hosting/domain/third-party credentials. All URLs below are **working local URLs**. See `docs/DEPLOYMENT.md` for exactly what is required to go live.

---

## 2. Quick start

Requirements: **Node.js ≥ 22.5** (uses built-in `node:sqlite`; tested on Node 24).

```bash
npm install
cp .env.example .env.local      # optional for local demo; set a real ZISTEA_SESSION_SECRET for production
npm run dev                     # http://localhost:3000
```

Or run the verified production build:

```bash
npm run build
npm start
```

The SQLite database is created automatically at `data/zistea.db` with the branch, five tables, two demo accounts, default settings and safe demo reservations.

### Demo accounts (local only)

| Portal | Email | Password |
| --- | --- | --- |
| Admin / Owner | `owner@zistea.in` | `Zistea@2026` |
| Staff | `staff@zistea.in` | `Staff@2026` |

> Change these immediately before any real deployment. Seed accounts are only created when the `admins` table is empty.

---

## 3. Access links

### Deployed (Vercel — verified)

| Surface | URL |
| --- | --- |
| 1. Customer website + My Booking | **https://zisteabooking.vercel.app** |
| 2. Admin sign-in | **https://adminzistea.vercel.app** |
| 3. Staff sign-in | **https://staffzistea.vercel.app** |

Production credentials are set as Vercel environment variables (`ZISTEA_OWNER_EMAIL` / `ZISTEA_OWNER_PASSWORD`, `ZISTEA_STAFF_EMAIL` / `ZISTEA_STAFF_PASSWORD`). They are not in this repository.

> **Demo-storage caveat:** the Vercel deployment uses SQLite at `/tmp`, which is ephemeral. Bookings work and are visible immediately, but data can disappear when a serverless instance restarts. Before real production use, connect a persistent hosted database (Neon/Postgres, Turso, or Firestore — see `docs/FIREBASE_MIGRATION.md`). Vercel Hobby also limits cron to daily; time-based jobs currently self-tick on API requests.

### Local

| Surface | URL |
| --- | --- |
| Customer | http://localhost:3000 |
| My Booking | http://localhost:3000/my-booking |
| Admin | http://localhost:3000/admin |
| Staff | http://localhost:3000/staff |

Health check: `/api/health` · Manual scheduler tick: `/api/cron`

---

## 4. Business rules (server-enforced)

- **Exactly five tables:** `Table 1` … `Table 5`. The word *Cabin* is never used.
- **No guest count:** every reservation is implicitly a couple booking.
- **Advance booking:** up to 7 days ahead; online booking closes 60 minutes before arrival.
- **Arrival grace:** 30 minutes. After the grace window, unarrived bookings become `no_show` and the table is released.
- **Pricing:** `total = 300 + ceil(max(0, duration - 90) / 30) × 150`.
- **Exit time:** computed from arrival + duration on the server.
- **Payment:** advance is `pending` until verified by staff (or a verified provider webhook). No client-side action can mark a payment successful.
- **Cancellation:** creates a refund record; staff marks it processed.
- **Extensions:** admin/staff only; price difference recorded as a verified payment.

All time-based logic uses the server clock expressed in **Asia/Kolkata (UTC+05:30)**.

---

## 5. Architecture

```
src/
├── app/
│   ├── page.tsx                     Cinematic home
│   ├── reserve/                     Reservation wizard
│   ├── my-booking/                  Customer lookup
│   ├── admin/(console)/             Protected owner console
│   ├── staff/(console)/             Protected staff console
│   └── api/                         Typed, validated JSON API
├── components/
│   ├── cinematic/                   R3F scene, GSAP/Framer reveals, fallbacks
│   ├── customer/                    Header, footer, wizard, sections, lookup
│   └── dashboard/                   Shell, admin views, staff console, login
└── lib/
    ├── db.ts                        Schema, seed, transactional access
    ├── pricing.ts                   Configurable pricing engine
    ├── availability.ts              Slot/table availability
    ├── reservation-service.ts       Booking lifecycle + scheduler
    ├── auth.ts                      Sessions, hashing, roles, audit
    ├── upi.ts / whatsapp.ts         Intent/QR, notification templates & dispatch
    └── time.ts / types.ts / api.ts  IST helpers, domain types, API helpers
```

Persistence uses **SQLite via Node's built-in `node:sqlite`**: a real SQL database with WAL, foreign keys and `BEGIN IMMEDIATE` write serialization, with no native compilation step. The service layer is deliberately isolated so it can be re-pointed at Firestore — see `docs/FIREBASE_MIGRATION.md`.

Collections/tables: `branches`, `tables`, `customers`, `reservations`, `payments`, `refunds`, `admins`, `settings`, `whatsapp_notifications`, `activity_logs`.

---

## 6. Verification

```bash
npm run typecheck     # strict TypeScript
npm test              # pricing + time unit tests
npx tsx scripts/smoke.ts   # domain-level booking smoke test
node scripts/e2e.mjs       # 43 HTTP checks against a running server
npm run build             # production build
```

The E2E run verifies: pricing points, UPI amount/QR, booking creation, overlap rejection, customer lookup, UTR submission, admin login, payment verification, instant booking, status transitions, extension pricing, cancellation/refund, notifications, audit logs, role permissions and page routing.

`scripts/cleanup-e2e.cjs` removes the test rows created by the E2E script.

---

## 7. Production requirements

See `docs/DEPLOYMENT.md` and `docs/IMPLEMENTATION_PLAN.md`. In short, going live requires:

1. A Node 22.5+ host (Vercel Node runtime, VPS, or container) and a domain.
2. A real session secret and rotated admin passwords.
3. A scheduled cron hitting `/api/cron` every minute (no-show release, reminders).
4. For automatic payments: Razorpay (or equivalent) keys + webhook secret. Until verified webhooks are tested, keep manual verification.
5. For automatic WhatsApp: Meta Business account, phone number ID, access token, and **approved templates**. Without these, notifications remain `Scheduled` and the UI uses click-to-chat.

No API keys or credentials are present in this repository.

---

## 8. Design notes

The WebGL scene is fully procedural — no downloaded low-quality models. It renders warm lighting, a set dining table, background tables, volumetric light beams, a floating 3D gold monogram, gold light streaks and floating particles, with a deeper scroll-driven camera dolly. Phones and constrained devices get a cheaper quality tier (still WebGL); `prefers-reduced-motion: reduce` gets a lightweight CSS composition. Additional lightweight 3D accents mount only while their section is visible. DPR is capped and antialiasing disabled for Android performance. Usability never depends on the animation.

The browser/tab icon is a custom ZISTEA gold monogram (`src/app/icon.svg`) applied on every page — no default or third-party icon is used.

The cinematic home page uses only the ZISTEA WebGL restaurant scene — no stock photography. The gallery is rendered from the same visual language with CSS-crafted light and shadow, so everything on the customer site belongs to ZISTEA. Drop in licensed ZISTEA photography later without changing the layout.
