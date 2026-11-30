const cases = [
  { base: "https://adminzistea.vercel.app", email: "owner@zistea.in", password: "tieKa5YxKis8", role: "owner" },
  { base: "https://staffzistea.vercel.app", email: "staff@zistea.in", password: "6bORWupb3LWJ", role: "staff" },
];
let failures = 0;
for (const c of cases) {
  let cookie = "";
  const req = async (path, options = {}) => {
    const headers = { ...(options.headers ?? {}) };
    if (options.body) headers["Content-Type"] = "application/json";
    if (cookie) headers.Cookie = cookie;
    const r = await fetch(c.base + path, { ...options, headers, redirect: "manual" });
    const sc = r.headers.get("set-cookie");
    if (sc) cookie = sc.split(";")[0];
    const text = await r.text();
    let json; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text };
  };
  let r = await req("/api/auth/login", { method: "POST", body: JSON.stringify({ email: c.email, password: c.password }) });
  const loginOk = r.status === 200 && r.json?.data?.role === c.role;
  r = await req("/api/admin?view=stats");
  const statsOk = r.status === 200 && typeof r.json?.data?.todayBookings === "number";
  console.log(`${loginOk && statsOk ? "PASS" : "FAIL"} ${c.base} :: login=${loginOk} stats=${statsOk}`);
  if (!loginOk || !statsOk) { failures += 1; console.log(r.text.slice(0, 200)); }
}
console.log(failures ? `${failures} PORTAL CHECK(S) FAILED` : "PORTAL CHECKS PASSED");
process.exit(failures ? 1 : 0);
