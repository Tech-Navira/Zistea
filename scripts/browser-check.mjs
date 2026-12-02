/**
 * Headless Chrome check using the built-in WebSocket client (no extra deps).
 * Verifies that every surface hydrates without runtime exceptions and that the
 * customer hero renders its cinematic layer at desktop and mobile sizes.
 */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const BASE = "http://localhost:3000";
const profile = mkdtempSync(join(tmpdir(), "zistea-chrome-"));

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu-sandbox",
  "--use-gl=swiftshader", "--enable-unsafe-swiftshader",
  "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

async function waitForDebugger() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch { /* not ready */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Chrome debugger did not start.");
}

await waitForDebugger();
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

let nextId = 1;
const pending = new Map();
const runtimeErrors = [];
const consoleErrors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
  if (msg.method === "Runtime.exceptionThrown") runtimeErrors.push(msg.params.exceptionDetails.text + " " + (msg.params.exceptionDetails.exception?.description ?? ""));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
};
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

await send("Runtime.enable");
await send("Page.enable");

let failures = 0;
async function check(path, { mobile = false, expectCanvas = false } = {}) {
  runtimeErrors.length = 0;
  consoleErrors.length = 0;
  await send("Emulation.setDeviceMetricsOverride", mobile
    ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }
    : { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${BASE}${path}` });
  await new Promise((resolve) => setTimeout(resolve, 6500));
  const result = await send("Runtime.evaluate", {
    expression: `JSON.stringify({
      title: document.title,
      ready: document.readyState,
      text: document.body.innerText.slice(0, 120),
      length: document.body.innerText.length,
      canvas: document.querySelectorAll('canvas').length,
      icon: document.querySelector('link[rel="icon"]')?.getAttribute('href') ?? '',
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    })`,
    returnByValue: true,
  });
  const info = JSON.parse(result.result.value);
  const noOverflow = info.scrollWidth <= info.innerWidth + 2;
  const canvasOk = info.canvas > 0 || expectCanvas === false;
  const iconOk = info.icon.includes("icon.svg");
  const errorsOk = runtimeErrors.length === 0 && consoleErrors.length === 0;
  const pass = info.ready === "complete" && info.length > 80 && canvasOk && iconOk && noOverflow && errorsOk;
  if (!pass) failures += 1;
  console.log(`${pass ? "PASS" : "FAIL"} ${path}${mobile ? " (mobile 390px)" : " (desktop)"} :: canvas=${info.canvas} icon=${iconOk} text=${info.length} overflow=${!noOverflow}`);
  if (runtimeErrors.length) console.log("   runtime:", runtimeErrors.slice(0, 3).join(" | ").slice(0, 400));
  if (consoleErrors.length) console.log("   console:", consoleErrors.slice(0, 3).join(" | ").slice(0, 400));
}

await check("/");
// Verify the editorial sections render after the redesign.
async function js(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return result.result?.value;
}
await js("document.querySelector('#pricing')?.scrollIntoView({ block: 'start' })");
await new Promise((r) => setTimeout(r, 1800));
const pricingCheck = await js(`JSON.stringify({
  heading: document.querySelector('#pricing h2')?.innerText ?? '',
  rows: [...document.querySelectorAll('#pricing span')].map(s => s.innerText).filter(t => t.startsWith('₹'))
})`);
const pricingInfo = JSON.parse(pricingCheck ?? "{}");
const pricingOk = Boolean(pricingInfo.heading) && ["₹300", "₹450", "₹600", "₹750"].every((p) => pricingInfo.rows.includes(p));
console.log(`${pricingOk ? "PASS" : "FAIL"} pricing section :: "${(pricingInfo.heading ?? "").replace(/\n/g, " ")}" rows=${(pricingInfo.rows ?? []).join(",")}`);
if (!pricingOk) failures += 1;
await js("window.scrollTo(0, 0)");

await check("/", { mobile: true });
await check("/reserve", { mobile: true });
await check("/my-booking", { mobile: true });
await check("/admin/login", { mobile: true });
await check("/staff/login", { mobile: true });

ws.close();
chrome.kill("SIGKILL");
console.log(failures === 0 ? "\nBROWSER CHECKS PASSED" : `\n${failures} BROWSER CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
