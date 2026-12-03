/**
 * ZISTEA end-to-end workflow check.
 *
 * Verifies that the two independent frontends work together through the
 * shared API: a booking created on the D2C site is visible in the admin
 * portal, an admin status change is reflected in the customer lookup, and
 * no admin surface is exposed through the public site.
 */
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Use the API's configured credentials when the caller has not overridden them.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apiEnv = join(root, "shared-api", ".env.local");
if (existsSync(apiEnv)) {
  for (const line of readFileSync(apiEnv, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

const API = process.env.API_URL ?? "http://localhost:4000";
const D2C = process.env.D2C_URL ?? "http://localhost:3000";
const ADMIN = process.env.ADMIN_URL ?? "http://localhost:3001";
const ADMIN_PASSWORD = process.env.ZISTEA_ADMIN_PASSWORD ?? "technavira";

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
  try { json = JSON.parse(text); } catch { /* HTML or plain text */ }
  const setCookies = response.headers.getSetCookie?.() ?? [];
  return {
    status: response.status,
    text,
    json,
    cookie: setCookies.map((c) => c.split(";")[0]).join("; "),
  };
}

function businessDate(offsetDays) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(Date.now());
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const date = new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

async function main() {
  console.log("1. Public website content");
  const home = await call(D2C, "/");
  assert(home.status === 200, "D2C homepage responds");
  assert(!home.text.includes("With only five tables"), "crossed-out phrase removed");
  assert(!home.text.includes("Each reservation is arranged for two"), "second crossed-out phrase removed");
  assert(!home.text.includes("Minutes, minimum"), "statistics block removed");
  assert(!home.text.includes("Arrival grace"), "information rows removed");
  assert(!home.text.includes("Time, beautifully spent"), "pricing section removed from landing page");
  assert(home.text.includes("A quiet kind of"), "brand story section preserved");
  for (const route of ["/reserve", "/my-booking"]) {
    const page = await call(D2C, route);
    assert(page.status === 200, `D2C page ${route} renders`);
  }
  const adminOnD2c = await call(D2C, "/admin");
  assert(adminOnD2c.status === 404, "admin portal is not exposed by the D2C app");
  const adminApiOnD2c = await call(D2C, "/api/admin?view=reservations");
  assert(adminApiOnD2c.status === 401, "D2C proxy rejects unauthenticated admin API access");

  console.log("2. Shared API and proxies");
  const health = await call(API, "/api/health");
  assert(health.status === 200 && health.json?.data?.status === "healthy", "shared API is healthy");
  const viaD2c = await call(D2C, "/api/health");
  assert(viaD2c.status === 200 && viaD2c.json?.data?.status === "healthy", "D2C proxy reaches shared API");
  const viaAdmin = await call(ADMIN, "/api/health");
  assert(viaAdmin.status === 200 && viaAdmin.json?.data?.status === "healthy", "Admin proxy reaches shared API");

  console.log("3. Customer booking through D2C");
  const date = businessDate(2);
  let slot = null;
  for (const time of ["19:00", "20:00", "13:00"]) {
    const availability = await call(D2C, "/api/availability", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ date, arrivalTime: time, durationMin: 90, online: true }),
    });
    const table = availability.json?.data?.tables?.find((t) => t.available);
    if (table) { slot = { tableId: table.tableId, arrivalTime: time }; break; }
  }
  assert(slot !== null, `an available table exists on ${date}`);

  const mobile = `98765${Date.now().toString().slice(-5)}`;
  const created = await call(D2C, "/api/reservations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      date, arrivalTime: slot.arrivalTime, durationMin: 90, tableId: slot.tableId,
      name: "Workflow Test Guest", mobile, occasion: "Integration check",
    }),
  });
  assert(created.status === 201 && created.json?.ok, "D2C creates a reservation via shared API");
  const reservation = created.json.data.reservation;
  assert(!!reservation?.booking_ref && !!reservation?.id, "booking reference and id returned");

  console.log("4. Admin login and reservation management");
  const loginPage = await call(ADMIN, "/admin/login");
  assert(loginPage.status === 200 && loginPage.text.includes("Sign in to ZISTEA"), "admin login page renders");
  assert(!loginPage.text.includes('name="email"'), "admin login has no email field");
  assert(loginPage.text.includes('type="password"'), "admin login asks only for a password");
  const login = await call(ADMIN, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: ADMIN_PASSWORD, portal: "admin" }),
  });
  assert(login.status === 200 && login.json?.ok, "admin logs in through the proxy");
  assert(!!login.cookie, "session cookie forwarded back from the API");

  const consolePage = await call(ADMIN, "/admin", {}, login.cookie);
  assert(consolePage.status === 200 && !consolePage.text.includes("Sign in to ZISTEA"), "admin console guard accepts session");
  for (const section of ["/admin/bookings", "/admin/tables", "/admin/settings"]) {
    const page = await call(ADMIN, section, {}, login.cookie);
    assert(page.status === 200, `admin section ${section} renders`);
  }
  const reservations = await call(ADMIN, "/api/admin?view=reservations", {}, login.cookie);
  assert(reservations.status === 200, "admin can list reservations");
  const visible = (reservations.json?.data ?? []).find((r) => r.booking_ref === reservation.booking_ref);
  assert(!!visible, "customer booking is visible in the admin portal");

  const status = await call(ADMIN, `/api/reservations/${reservation.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "status", status: "confirmed" }),
  }, login.cookie);
  assert(status.status === 200 && status.json?.ok, "admin updates reservation status");

  console.log("5. Customer sees admin change");
  const lookup = await call(D2C, "/api/reservations/lookup", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ reference: reservation.booking_ref, mobile }),
  });
  assert(lookup.status === 200 && lookup.json?.data?.status === "confirmed", "admin status change reflected in customer lookup");

  const logout = await call(ADMIN, "/api/auth/logout", { method: "POST" }, login.cookie);
  assert(logout.status === 200, "admin logout works");
  const afterLogout = await call(ADMIN, "/admin", {}, "");
  assert(afterLogout.status === 307 || afterLogout.status === 302, "admin console redirects when logged out");

  console.log("6. Staff portal (same admin codebase, separate role)");
  const staffLoginPage = await call(ADMIN, "/staff/login");
  assert(staffLoginPage.status === 200, "staff login page renders");
  const staffLogin = await call(ADMIN, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: ADMIN_PASSWORD, portal: "staff" }),
  });
  assert(staffLogin.status === 200 && staffLogin.json?.data?.role === "staff", "staff logs in through the proxy");
  const staffConsole = await call(ADMIN, "/staff", {}, staffLogin.cookie);
  assert(staffConsole.status === 200 && !staffConsole.text.includes("Sign in to ZISTEA"), "staff console guard accepts session");
  const adminRedirect = await call(ADMIN, "/admin", {}, staffLogin.cookie);
  assert(adminRedirect.status === 307 || adminRedirect.status === 302, "staff cannot open the owner admin console");
  const ownerSettings = await call(ADMIN, "/api/admin?view=settings", {}, staffLogin.cookie);
  assert(ownerSettings.status === 403, "staff cannot read owner-only settings");
  const staffAvailability = await call(ADMIN, "/api/availability", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ date, arrivalTime: slot.arrivalTime, durationMin: 90, online: false }),
  }, staffLogin.cookie);
  assert(staffAvailability.status === 200 && staffAvailability.json?.ok, "staff availability check works");

  console.log("7. Password lockout (two strikes, one minute)");
  const loginWith = (password) => call(ADMIN, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password, portal: "admin" }),
  });
  const firstWrong = await loginWith("definitely-wrong-password");
  assert(firstWrong.status === 401 && firstWrong.json?.remainingAttempts === 1, "first wrong password leaves one attempt");
  const secondWrong = await loginWith("definitely-wrong-password");
  assert(secondWrong.status === 429 && secondWrong.json?.locked === true, "second wrong password triggers lockout");
  assert(secondWrong.json?.retryAfterSeconds >= 55 && secondWrong.json?.retryAfterSeconds <= 60, "lockout lasts one minute");
  assert(typeof secondWrong.json?.lockedUntil === "number", "response includes lockout expiry for the countdown");
  const blocked = await loginWith(ADMIN_PASSWORD);
  assert(blocked.status === 429 && blocked.json?.locked === true, "correct password is rejected during lockout");
  const dbPath = join(root, "shared-api", "data", "zistea.db");
  if (existsSync(dbPath)) {
    const db = new DatabaseSync(dbPath);
    db.prepare("UPDATE auth_attempts SET failures = 0, locked_until = 0").run();
    db.close();
    const recovered = await loginWith(ADMIN_PASSWORD);
    assert(recovered.status === 200 && recovered.json?.ok, "login succeeds again once the lockout expires");
  } else {
    console.log("  note: local DB unavailable; lockout expiry was verified by unit tests");
  }

  console.log(`\nAll ${checks} checks passed. Booking ${reservation.booking_ref} created and managed successfully.`);
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});
