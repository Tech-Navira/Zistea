import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9444;
const BASE = "http://localhost:3000";
const profile = mkdtempSync(join(tmpdir(), "zistea-qr-"));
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
const logs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push("console: " + m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Runtime.exceptionThrown") logs.push("exception: " + m.params.exceptionDetails.text);
};
const send = (method, params = {}) => { const n = id++; ws.send(JSON.stringify({ id: n, method, params })); return new Promise((r) => pending.set(n, r)); };
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: `${BASE}/reserve` });
await pause(3000);

const dump = await ev(`JSON.stringify([...document.querySelectorAll('button')].map((b,i)=>({i,t:b.textContent.trim().slice(0,40),c:b.className.slice(0,60)})))`);
console.log("BUTTONS:", dump);

await ev(`(()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.className.includes('py-4'))[2];b&&b.click();return !!b})()`);
await pause(300);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.className.includes('py-3')&&x.textContent.trim()==='07:00 PM');b&&b.click();return !!b})()`);
await pause(1800);
console.log("AFTER DATE/TIME:", await ev(`document.body.innerText.slice(0,900)`));

await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Continue'));b&&b.click();return !!b})()`);
await pause(600);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.className.includes('py-6')&&!x.disabled);b&&b.click();return !!b})()`);
await pause(300);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Continue'));b&&b.click();return !!b})()`);
await pause(500);
await ev(`(()=>{const i=document.querySelectorAll('input')[0];const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,'QR Test Guest');i.dispatchEvent(new Event('input',{bubbles:true}));const m=document.querySelectorAll('input')[1];set.call(m,'9998877766');m.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
await pause(300);
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith('Review booking'));if(b&&!b.disabled)b.click();return !!b})()`);
await pause(700);
console.log("STEP4:", (await ev(`document.body.innerText`)).slice(-900));
console.log("PREVIEW QR:", await ev(`(()=>{const i=document.querySelector('img[alt="UPI payment QR preview"]');return i?i.src.slice(0,40):'NO IMG'})()`));

await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Confirm booking'));if(b&&!b.disabled)b.click();return !!b})()`);
await pause(4000);
console.log("AFTER CONFIRM:", (await ev(`document.body.innerText`)).slice(-1000));
console.log("QR IMG:", await ev(`(()=>{const i=document.querySelector('img[alt="UPI payment QR code"]');return i?i.src.slice(0,60):'NO IMG'})()`));
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('View confirmation'));b&&b.click();return !!b})()`);
await pause(600);
console.log("CONFIRMATION:", (await ev(`document.body.innerText`)).includes("Your table is yours") ? "VISIBLE" : "MISSING");
console.log("LOGS:", logs.slice(0, 10));
ws.close();
chrome.kill("SIGKILL");
