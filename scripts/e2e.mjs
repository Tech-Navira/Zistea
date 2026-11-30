const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let failures = 0;
let cookie = "";

function assert(condition, label, detail = "") {
  if (condition) console.log(`  PASS  ${label}`);
  else { console.log(`  FAIL  ${label} ${detail}`); failures += 1; }
}

async function request(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${BASE}${path}`, { ...options, headers, redirect: "manual" });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  return { status: response.status, json, text, location: response.headers.get("location") };
}

function istDate(offsetDays = 0) {
  const now = new Date(Date.now() + 330 * 60000 + offsetDays * 86400000);
  return now.toISOString().slice(0, 10);
}

console.log("== ZISTEA end-to-end verification ==\n");

let r = await request("/api/health");
assert(r.status === 200 && r.json?.ok, "health endpoint", r.text.slice(0, 120));

r = await request("/api/pricing");
const presets = r.json?.data?.presets ?? [];
assert(presets.map((p) => p.total).join(",") === "300,450,600,750", "pricing presets 300/450/600/750", JSON.stringify(presets.map((p) => p.total)));

r = await request("/api/public/settings");
assert(r.json?.data?.upiId === "8923145213@paytm", "public settings expose configured UPI ID", r.text.slice(0, 120));

r = await request("/api/admin?view=stats");
assert(r.status === 401, "admin API rejects unauthenticated request", `status ${r.status}`);

const date = istDate(2);
r = await request("/api/availability", { method: "POST", body: JSON.stringify({ date, arrivalTime: "19:00", durationMin: 120 }) });
assert(r.json?.ok && r.json.data.tables.length === 5, "availability returns five tables", r.text.slice(0, 160));

r = await request("/api/reservations", { method: "POST", body: JSON.stringify({
  date, arrivalTime: "19:00", durationMin: 120, tableId: "table-3",
  name: "E2E Guest", mobile: "8888811111", occasion: "Anniversary", specialRequest: "Quiet corner",
})});
assert(r.status === 201 && r.json?.ok, "online reservation created", r.text.slice(0, 220));
const booking = r.json?.data?.reservation;
const reference = booking?.booking_ref;
assert(booking?.status === "pending_payment" && booking?.advance_amount === 450, "booking pending with correct ₹450 advance", JSON.stringify(booking));
assert(r.json?.data?.upi?.qrDataUrl?.startsWith("data:image/png"), "UPI QR generated", "");
assert(r.json?.data?.upi?.uri?.includes("am=450.00"), "UPI intent uses exact amount", "");

r = await request("/api/reservations", { method: "POST", body: JSON.stringify({
  date, arrivalTime: "19:00", durationMin: 90, tableId: "table-3", name: "Overlap Guest", mobile: "8888811112",
})});
assert(r.status === 409 && !r.json.ok, "overlapping booking rejected", r.text.slice(0, 180));

r = await request("/api/reservations/lookup", { method: "POST", body: JSON.stringify({ reference, mobile: "8888811111" }) });
assert(r.json?.ok && r.json.data.customer_name === "E2E Guest", "customer booking lookup", r.text.slice(0, 140));
r = await request("/api/reservations/lookup", { method: "POST", body: JSON.stringify({ reference, mobile: "9999999999" }) });
assert(!r.json?.ok, "lookup rejects wrong mobile", "");

r = await request(`/api/reservations/${booking.id}/utr`, { method: "POST", body: JSON.stringify({ utr: "E2EUTR123456" }) });
assert(r.json?.ok && r.json.data.payments[0].utr === "E2EUTR123456", "UTR submission recorded", r.text.slice(0, 160));

// Owner login
cookie = "";
r = await request("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "owner@zistea.in", password: "Zistea@2026" }) });
assert(r.status === 200 && r.json?.data?.role === "owner", "owner login", r.text.slice(0, 140));
const ownerCookie = cookie;

r = await request("/api/admin?view=stats");
assert(r.status === 200 && typeof r.json?.data?.todayBookings === "number", "admin stats with session", r.text.slice(0, 140));

r = await request("/api/admin?view=reservations");
const all = r.json?.data ?? [];
const found = all.find((b) => b.id === booking.id);
const pendingPayment = found?.payments?.find((p) => p.status === "pending");
assert(!!pendingPayment, "pending payment visible to admin", "");

r = await request("/api/payments/verify", { method: "POST", body: JSON.stringify({ paymentId: pendingPayment.id, utr: "E2EUTR123456" }) });
assert(r.json?.ok, "admin verifies payment", r.text.slice(0, 140));

r = await request("/api/reservations/lookup", { method: "POST", body: JSON.stringify({ reference, mobile: "8888811111" }) });
assert(r.json?.data?.status === "confirmed" && r.json?.data?.payment_status === "verified", "booking confirmed after verification", r.text.slice(0, 160));

// Instant staff booking via admin API
r = await request("/api/admin", { method: "POST", body: JSON.stringify({
  action: "instant_booking", date, arrivalTime: "19:30", durationMin: 150,
  tableId: "table-4", name: "Instant Guest", mobile: "8888811113", paymentMethod: "cash",
})});
assert(r.status === 201 && r.json?.data?.reservation?.status === "confirmed", "instant booking confirmed", r.text.slice(0, 180));
const instant = r.json?.data?.reservation;
assert(r.json?.data?.price?.total === 600, "instant booking priced ₹600", "");

r = await request(`/api/reservations/${instant.id}`, { method: "PATCH", body: JSON.stringify({ action: "status", status: "arrived" }) });
assert(r.json?.data?.status === "arrived", "mark arrived", r.text.slice(0, 120));
r = await request(`/api/reservations/${instant.id}`, { method: "PATCH", body: JSON.stringify({ action: "status", status: "occupied" }) });
assert(r.json?.data?.status === "occupied", "mark occupied", r.text.slice(0, 120));
r = await request(`/api/reservations/${instant.id}`, { method: "PATCH", body: JSON.stringify({ action: "extend", extraMinutes: 30 }) });
assert(r.json?.data?.duration_min === 180 && r.json?.data?.advance_amount === 750, "extension recalculates price to ₹750", r.text.slice(0, 160));
r = await request(`/api/reservations/${instant.id}`, { method: "PATCH", body: JSON.stringify({ action: "status", status: "completed" }) });
assert(r.json?.data?.status === "completed", "mark completed", r.text.slice(0, 120));

r = await request("/api/reservations/cancel", { method: "POST", body: JSON.stringify({ reference, mobile: "8888811111" }) });
assert(r.json?.ok && r.json.data.status === "cancelled", "customer cancellation", r.text.slice(0, 140));
assert(r.json?.data?.refunds?.length === 1, "refund record created on cancellation", "");

r = await request("/api/refunds");
const refund = r.json?.data?.[0];
assert(!!refund, "refund register lists refund", "");
r = await request("/api/refunds", { method: "POST", body: JSON.stringify({ refundId: refund.id }) });
assert(r.json?.ok, "refund processed", r.text.slice(0, 120));

r = await request("/api/notifications");
assert(Array.isArray(r.json?.data) && r.json.data.length > 0, "notification history", r.text.slice(0, 120));
r = await request("/api/notifications", { method: "POST", body: JSON.stringify({ reservationId: instant.id }) });
assert(r.json?.ok, "manual reminder scheduled", r.text.slice(0, 120));

r = await request("/api/admin?view=logs");
assert(r.status === 200 && Array.isArray(r.json?.data), "activity logs", r.text.slice(0, 120));

r = await request("/api/admin", { method: "PUT", body: JSON.stringify({ basePrice: 300, incrementPrice: 150 }) });
assert(r.json?.ok && r.json.data.basePrice === 300, "settings update", r.text.slice(0, 140));

// Staff access control
cookie = "";
r = await request("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "staff@zistea.in", password: "Staff@2026" }) });
assert(r.status === 200 && r.json?.data?.role === "staff", "staff login", r.text.slice(0, 140));
const staffCookie = cookie;
r = await request("/api/admin?view=stats");
assert(r.status === 200, "staff can read operational stats", `status ${r.status}`);
cookie = staffCookie;
r = await request("/api/admin?view=logs");
assert(r.status === 403, "staff blocked from audit logs", `status ${r.status}`);
cookie = staffCookie;
r = await request("/api/admin?view=settings");
assert(r.status === 403, "staff blocked from settings", `status ${r.status}`);

// Page smoke checks (no auth)
cookie = "";
for (const path of ["/", "/reserve", "/my-booking", "/admin/login", "/staff/login"]) {
  r = await request(path);
  assert(r.status === 200, `page ${path} renders`, `status ${r.status}`);
}
r = await request("/admin");
assert(r.status === 307 && r.location?.includes("/admin/login"), "admin route redirects to login", `${r.status} ${r.location}`);
r = await request("/staff");
assert(r.status === 307 && r.location?.includes("/staff/login"), "staff route redirects to login", `${r.status} ${r.location}`);

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
