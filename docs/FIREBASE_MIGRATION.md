# Firebase Migration Path (optional)

The brief specified Firebase Auth + Firestore as the preferred production stack. The delivered application uses an equivalent, fully working local stack so it could be built, run and verified without external credentials. The domain logic is isolated in `src/lib/*-service.ts` so the data layer can be swapped without changing business rules or UI.

## What stays the same
- `src/lib/pricing.ts`, `src/lib/availability.ts`, `src/lib/time.ts`, `src/lib/upi.ts`, `src/lib/whatsapp.ts`
- All API route validation and role checks (`requireRole`, `currentUser`)
- All React components and the 3D scene

## What changes

### 1. Authentication → Firebase Authentication
- Replace `src/lib/auth.ts` internals with Firebase Admin verification of the session cookie:
  ```ts
  const decoded = await getAuth().verifySessionCookie(cookie, true);
  ```
- Use the Firebase Client SDK for the login UI and mint session cookies through a server endpoint.
- Keep the `SessionUser` shape (`id`, `name`, `email`, `role`) so `requireRole` and dashboards are untouched.
- Store the role in a Firestore `admins` document and check it server-side on every request.

### 2. Persistence → Firestore
Map the existing tables to collections:

| Current table | Firestore collection |
| --- | --- |
| branches | `branches` |
| tables | `branches/{branchId}/tables` |
| customers | `customers` |
| reservations | `reservations` |
| payments | `payments` |
| refunds | `refunds` |
| admins | `admins` |
| settings | `settings/zistea` |
| whatsapp_notifications | `whatsapp_notifications` |
| activity_logs | `activity_logs` |

Required indexes:
- `reservations`: `date ASC`, `status ASC`, `table_id ASC` (composite), `booking_ref` + `customer_mobile` (composite).
- `payments`: `reservation_id ASC`, `status ASC`.
- `whatsapp_notifications`: `status ASC`, `scheduled_for ASC`.

### 3. Concurrency (critical)
SQLite's `BEGIN IMMEDIATE` must be replaced by a Firestore transaction on a **shared contention document**, e.g. `settings/zistea_availability_lock`:
1. In `runTransaction`, read the lock and the candidate slot's reservations.
2. Re-check overlap inside the transaction.
3. Write the reservation and update the lock's `updatedAt`.

Firestore transactions retry on contention; the overlap check must remain inside the retryable callback. Do **not** rely on client-side availability results.

### 4. Trusted time
Use `FieldValue.serverTimestamp()` for created/updated times, or continue with the IST helpers for business wall-clock fields (`date`, `arrival_time`, `exit_time`). Never use the browser clock for cutoff/no-show decisions.

### 5. Scheduled jobs
Use Cloud Functions v2 with `onSchedule("every 1 minutes")` calling the same `runSchedulerTick()` logic, translated to Firestore batch writes. WhatsApp dispatch can be a second scheduled function.

### 6. Rules
Deny all client reads/writes except:
- `customers` create (optional) and `reservations` create with strict field validation — preferably route all writes through callable/HTTPS functions so the pricing and concurrency logic cannot be bypassed.
- Admin/staff reads only when `request.auth.token.role` is `admin` or `staff` (verified server-side).

---

## Decision record
Firebase was not configured in this delivery because no Firebase project, service account or API keys were provided, and the brief explicitly forbids fake/incomplete claims. The current stack is real, persistent, transactional and fully tested locally; the migration above is the documented path to the preferred infrastructure.
