const BASE = "http://localhost:3000";
for (const [email, password, role] of [
  ["owner@zistea.in", "tieKa5YxKis8", "owner"],
  ["empirestaff", "empire@321", "staff"],
]) {
  const r = await fetch(BASE + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  console.log(`${r.status === 200 && j.data?.role === role ? "PASS" : "FAIL"} local ${role} :: ${r.status} ${JSON.stringify(j).slice(0, 120)}`);
}
