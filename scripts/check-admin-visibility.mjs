const BASE = "http://localhost:3000";
let cookie = "";
async function req(path, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  const r = await fetch(BASE + path, { ...options, headers });
  const sc = r.headers.get("set-cookie");
  if (sc) cookie = sc.split(";")[0];
  const j = await r.json();
  return { status: r.status, j };
}
for (const [email, password, portal] of [
  ["owner@zistea.in", "Zistea@2026", "owner"],
  ["staff@zistea.in", "Staff@2026", "staff"],
]) {
  cookie = "";
  let r = await req("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  console.log(portal, "login:", r.status, r.j?.data?.role);
  r = await req("/api/admin?view=reservations");
  const list = r.j?.data ?? [];
  console.log(portal, "reservations visible:", r.status, list.length, list.slice(0, 3).map((b) => `${b.booking_ref}/${b.customer_name}/${b.date}`));
  r = await req("/api/admin?view=stats");
  console.log(portal, "stats:", r.status, JSON.stringify(r.j?.data ?? r.j?.error));
}
