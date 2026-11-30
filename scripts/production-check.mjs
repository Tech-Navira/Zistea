const BASE = "https://zisteabooking.vercel.app";
const OWNER = { email: "owner@zistea.in", password: "tieKa5YxKis8" };
const STAFF = { email: "staff@zistea.in", password: "6bORWupb3LWJ" };
let cookie = "";
let failures = 0;
const check = (cond, label, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${label}${detail ? " :: " + detail : ""}`);
  if (!cond) failures += 1;
};
async function req(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  const r = await fetch(BASE + path, { ...options, headers, redirect: "manual" });
  const sc = r.headers.get("set-cookie");
  if (sc) cookie = sc.split(";")[0];
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text };
}
function istDate(offset) {
  return new Date(Date.now() + 330 * 60000 + offset * 86400000).toISOString().slice(0, 10);
}

let r = await req("/api/health");
check(r.status === 200 && r.json?.ok, "production health", r.text.slice(0, 100));
r = await req("/api/public/settings");
check(r.json?.data?.upiId === "8923145213@paytm", "production UPI config", r.json?.data?.upiId);

cookie = "";
r = await req("/api/auth/login", { method: "POST", body: JSON.stringify(OWNER) });
check(r.status === 200 && r.json?.data?.role === "owner", "owner login with generated password", r.text.slice(0, 120));
const ownerCookie = cookie;
r = await req("/api/admin?view=stats");
check(r.status === 200, "owner stats", r.text.slice(0, 120));

const date = istDate(3);
r = await req("/api/reservations", { method: "POST", body: JSON.stringify({
  date, arrivalTime: "19:30", durationMin: 120, tableId: "table-2",
  name: "Live Check Guest", mobile: "7777711111", source: "online",
})});
check(r.status === 201, "live booking created", r.text.slice(0, 180));
const ref = r.json?.data?.reservation?.booking_ref;
const id = r.json?.data?.reservation?.id;
check(Boolean(r.json?.data?.upi?.qrDataUrl?.startsWith("data:image/png")), "live QR generated");

r = await req("/api/reservations/lookup", { method: "POST", body: JSON.stringify({ reference: ref, mobile: "7777711111" }) });
check(r.json?.ok, "live booking lookup", r.text.slice(0, 120));

cookie = ownerCookie;
r = await req("/api/admin?view=reservations");
check((r.json?.data ?? []).some((b) => b.booking_ref === ref), "booking visible to owner", `count=${r.json?.data?.length ?? 0}`);

cookie = "";
r = await req("/api/auth/login", { method: "POST", body: JSON.stringify(STAFF) });
check(r.status === 200 && r.json?.data?.role === "staff", "staff login with generated password", r.text.slice(0, 120));
r = await req("/api/admin?view=reservations");
check((r.json?.data ?? []).some((b) => b.booking_ref === ref), "booking visible to staff", `count=${r.json?.data?.length ?? 0}`);

console.log(`\n${failures === 0 ? "PRODUCTION CHECKS PASSED" : failures + " PRODUCTION CHECK(S) FAILED"}`);
process.exit(failures ? 1 : 0);
