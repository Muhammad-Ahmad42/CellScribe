import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "../../apps/web/node_modules/@playwright/test/index.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const WEB = join(ROOT, "apps/web");
const LIVE_DIST = ".next-agents/live";
const PORT = 3700;
const PLAIN_KB = 300;
const DATA_KB = 360;
const SIGNED_OUT_KB = 305;
const listed = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const DATA_ROUTES = listed("./data-routes.json");
const SIGNED_OUT_ROUTES = listed("./signed-out-routes.json");
const SAMPLE_ID = "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10";

function measuredRoutes() {
  const manifest = join(WEB, LIVE_DIST, "app-path-routes-manifest.json");
  if (!existsSync(manifest)) throw new Error("No live build: run node scripts/checks/live-build-check.mjs first.");
  const routes = [...new Set(Object.values(JSON.parse(readFileSync(manifest, "utf8"))))];
  const unknown = [...DATA_ROUTES, ...SIGNED_OUT_ROUTES].filter((route) => !routes.includes(route));
  if (unknown.length > 0) throw new Error(`a route list names no route of the build: ${unknown.join(", ")}`);
  return routes
    .filter((route) => !route.includes("[...") && route !== "/_global-error")
    .map((route) => ({ route, path: route.replace(/\[[^\]]+\]/g, SAMPLE_ID), limit: limitOf(route) }));
}

function limitOf(route) {
  if (DATA_ROUTES.includes(route)) return DATA_KB;
  return SIGNED_OUT_ROUTES.includes(route) ? SIGNED_OUT_KB : PLAIN_KB;
}

const fits = ({ bytes, limit }) => bytes <= limit * 1024;

function startLive() {
  const next = join(WEB, "node_modules/next/dist/bin/next");
  const env = { ...process.env, CELLSCRIBE_DIST_DIR: LIVE_DIST, NEXT_TELEMETRY_DISABLED: "1" };
  return spawn(process.execPath, [next, "start", "--port", String(PORT)], { cwd: WEB, env, stdio: "ignore" });
}

async function waitFor(origin) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await fetch(origin);
      return;
    } catch {
      await new Promise((done) => setTimeout(done, 500));
    }
  }
  throw new Error(`the live build did not answer at ${origin}`);
}

async function scriptBytes(browser, url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send("Network.enable");
  const kinds = new Map();
  let bytes = 0;
  session.on("Network.responseReceived", (event) => kinds.set(event.requestId, event.type));
  session.on("Network.loadingFinished", (event) => {
    if (kinds.get(event.requestId) === "Script") bytes += event.encodedDataLength;
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await context.close();
  return bytes;
}

async function launch() {
  try {
    return await chromium.launch();
  } catch {
    return chromium.launch({ channel: "chrome" });
  }
}

async function main() {
  const origin = `http://localhost:${PORT}`;
  const app = startLive();
  try {
    await waitFor(origin);
    const browser = await launch();
    const results = [];
    for (const each of measuredRoutes()) results.push({ ...each, bytes: await scriptBytes(browser, `${origin}${each.path}`) });
    await browser.close();
    for (const each of results) {
      const verdict = fits(each) ? "PASS" : "FAIL";
      process.stdout.write(`${verdict}  ${each.route}  ${(each.bytes / 1024).toFixed(1)} KB of ${each.limit} KB\n`);
    }
    if (!results.every(fits)) process.exitCode = 1;
  } finally {
    app.kill();
  }
}

await main();
// The JavaScript budget (06 §16), signed out as a floor (B63): 300 KB of gzip script a route, 360 with data, 305 signed out (P188).
