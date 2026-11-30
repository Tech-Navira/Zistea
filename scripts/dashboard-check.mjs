import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9555;
const BASE = "http://localhost:3000";
const profile = mkdtempSync(join(tmpdir(), "zistea-dash-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-sandbox", "--disable-dev-shm-usage", "about:blank"], { stdio: "ignore" });
for (let i = 0; i < 60; i += 1) {
  try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 250));
}
const target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 1;
const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } };
const send = (method, params = {}) => { const n = id++; ws.send(JSON.stringify({ id: n, method, params })); return new Promise((r) => pending.set(n, r)); };
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable"); await send("Page.enable");

async function check(path, email, password) {
  await send("Page.navigate", { url: `${BASE}/admin/login` });
  await pause(1200);
  await js(`fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'${email}',password:'${password}'})}).then(r=>r.json())`);
  await pause(500);
  await send("Page.navigate", { url: `${BASE}${path}` });
  await pause(3000);
  const info = await js(`JSON.stringify({url:location.pathname,text:document.body.innerText.slice(0,1500)})`);
  const data = JSON.parse(info);
  const hasBooking = data.text.includes("ZST-273916") || data.text.includes("ZST-927317");
  console.log(`${path} (${email}) -> ${data.url} :: ${hasBooking ? "BOOKING VISIBLE" : "no booking in first screen"}`);
  if (!hasBooking) console.log("   text:", data.text.slice(0, 400).replace(/\n/g, " | "));
}
await check("/admin", "owner@zistea.in", "Zistea@2026");
await check("/staff", "staff@zistea.in", "Staff@2026");
ws.close(); chrome.kill("SIGKILL");
