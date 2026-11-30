import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9666;
const profile = mkdtempSync(join(tmpdir(), "zistea-form-"));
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
const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
};
const send = (method, params = {}) => { const n = id++; ws.send(JSON.stringify({ id: n, method, params })); return new Promise((r) => pending.set(n, r)); };
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable"); await send("Page.enable");

async function attempt(label, url, user, pass) {
  await send("Page.navigate", { url });
  await pause(2500);
  const inputs = await js(`document.querySelectorAll('input').length`);
  const before = await js(`document.body.innerText.slice(0,300)`);
  await js(`(()=>{
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    const a=document.querySelectorAll('input')[0], b=document.querySelectorAll('input')[1];
    set.call(a,${JSON.stringify(user)}); a.dispatchEvent(new Event('input',{bubbles:true}));
    set.call(b,${JSON.stringify(pass)}); b.dispatchEvent(new Event('input',{bubbles:true}));
    return true;
  })()`);
  await pause(300);
  await js(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.toLowerCase().includes('sign in'));b&&b.click();return !!b})()`);
  await pause(3500);
  const after = await js(`JSON.stringify({path:location.pathname, host:location.host, text:document.body.innerText.slice(0,400)})`);
  const info = JSON.parse(after);
  console.log(`\n${label}: inputs=${inputs}`);
  console.log("  before:", before.replace(/\n/g, " | ").slice(0, 150));
  console.log("  after :", info.host + info.path, "::", info.text.replace(/\n/g, " | ").slice(0, 220));
}

await attempt("STAFF", "https://staffzistea.vercel.app", "empirestaff", "empire@321");
await attempt("ADMIN", "https://adminzistea.vercel.app", "owner@zistea.in", "tieKa5YxKis8");
console.log("\nERRORS:", errors.slice(0, 5));
ws.close(); chrome.kill("SIGKILL");
