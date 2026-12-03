/**
 * Live workflow check for the deployed ZISTEA applications.
 * Creates one test booking, verifies it (and its payment UTR) appear in the
 * admin portal through the shared API, then cancels the test booking.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envFile = join(root, "shared-api", ".env.local");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}
const D2C = process.env.D2C_URL ?? "https://zisteabooking.vercel.app";
const ADMIN = process.env.ADMIN_URL ?? "https://adminzistea.vercel.app";
const API = process.env.API_URL ?? "https://zistea-api.vercel.app";
const PASSWORD = process.env.ZISTEA_ADMIN_PASSWORD ?? "technavira";

let checks = 0;
function assert(condition, message) {
  checks += 1;
  if (!condition) throw new Error(`FAIL: ${message}`);
  console.log(`  ok ${checks}: ${message}`);
}
async function call(base, path, options = {}, cookie = "") {
  const headers = { ...(options.headers ?? {}) };
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${base}${path}`, { ...options, headers, redirect: "manual" });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return {
    status: response.status,
    text,
    json,
    cookie: (response.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; "),
  };
}
function businessDate(offset) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(Date.now());
  const get = (t) => parts.find((p) => p.type === t).value;
  const d = new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function main() {
  console.log(`D2C: ${D2C}\nAdmin: ${ADMIN}\nAPI: ${API}\n`);

  console.log("1. Deployed applications");
  const home = await call(D2C, "/");
  assert(home.status === 200, "D2C homepage responds");
  assert(!home.text.includes("Time, beautifully spent") && !home.text.includes("Arrival grace"), "landing cleanup is live");
  assert(!home.text.includes("/admin"), "no admin links on the public site");
  const healthApi = await call(API, "/api/health");
  assert(healthApi.status === 200 && healthApi.json?.data?.status === "healthy", "shared API is healthy");
  const healthD2c = await call(D2C, "/api/health");
  assert(healthD2c.status === 200 && healthD2c.json?.data?.status === "healthy", "D2C proxy reaches shared API");
  const healthAdmin = await call(ADMIN, "/api/health");
  assert(healthAdmin.status === 200 && healthAdmin.json?.data?.status === "healthy", "Admin proxy reaches shared API");
  const loginPage = await call(ADMIN, "/admin/login");
  assert(loginPage.status === 200 && !loginPage.text.includes('name="email"'), "admin login is password-only");

  console.log("2. Admin session");
  const login = await call(ADMIN, "/api/auth/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: PASSWORD, portal: "admin" }),
  });
  assert(login.status === 200 && login.json?.ok, "admin login works in production");
  assert(!!login.cookie, "session cookie forwarded through proxy");
  const consolePage = await call(ADMIN, "/admin", {}, login.cookie);
  assert(consolePage.status === 200, "admin console opens with session");

  console.log("3. Booking + payment flow through D2C into Admin");
  const date = businessDate(2);
  let slot = null;
  for (const time of ["19:00", "20:00", "13:00"]) {
    const availability = await call(D2C, "/api/availability", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ date, arrivalTime: time, durationMin: 90, online: true }),
    });
    const table = availability.json?.data?.tables?.find((t) => t.available);
    if (table) { slot = { tableId: table.tableId, arrivalTime: time }; break; }
  }
  assert(slot !== null, `a table is available on ${date}`);
  const mobile = `98765${Date.now().toString().slice(-5)}`;
  const created = await call(D2C, "/api/reservations", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ date, arrivalTime: slot.arrivalTime, durationMin: 90, tableId: slot.tableId, name: "Live Check Guest", mobile }),
  });
  assert(created.status === 201 && created.json?.ok, "booking created on live D2C site");
  const reservation = created.json.data.reservation;
  assert(!!reservation?.booking_ref, "booking reference returned");

  const before = await call(ADMIN, "/api/admin?view=reservations", {}, login.cookie);
  assert(before.status === 200, "admin can list reservations");
  assert((before.json?.data ?? []).some((r) => r.booking_ref === reservation.booking_ref), "new D2C booking appears in admin portal");

  const utr = `LIVE${Date.now().toString().slice(-8)}`;
  const submitted = await call(D2C, `/api/reservations/${reservation.id}/utr`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ utr }),
  });
  assert(submitted.status === 200 && submitted.json?.ok, "customer submitted payment UTR through D2C");
  const detail = await call(ADMIN, `/api/reservations/${reservation.id}`, {}, login.cookie);
  assert(detail.status === 200, "admin can open booking details");
  assert(JSON.stringify(detail.json?.data ?? {}).includes(utr), "payment UTR from website is visible to admin");

  console.log("4. Cleanup");
  const cancelled = await call(D2C, "/api/reservations/cancel", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ reference: reservation.booking_ref, mobile }),
  });
  assert(cancelled.status === 200 && cancelled.json?.ok, "test booking cancelled via customer site");
  console.log(`\nAll ${checks} live checks passed. Booking ${reservation.booking_ref} created, verified in admin and cancelled.`);
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});
