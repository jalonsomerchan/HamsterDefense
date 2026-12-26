import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// Emulate two consecutive Pages deployments, including its ten-minute
// HTTP cache. The second version really changes the precached HTML revision.
const root = resolve("dist");
const base = "/";
const original = await readFile(resolve(root, "index.html"), "utf8");
const worker = await readFile(resolve(root, "sw.js"), "utf8");
const hash = (value) => createHash("md5").update(value).digest("hex");
const second = original.replace(
  "</head>",
  '<meta name="test-release" content="2"></head>',
);
const secondWorker = worker.replace(
  /url:"index.html",revision:"[^"]+"/,
  'url:"index.html",revision:"' + hash(second) + '"',
);
assert.notEqual(secondWorker, worker);
let version = 1;
let workerFetches = 0;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (!url.startsWith(base)) {
    res.writeHead(404).end();
    return;
  }
  const name = url.slice(base.length) || "index.html";
  const path = resolve(root, name);
  if (!path.startsWith(root + "/")) {
    res.writeHead(404).end();
    return;
  }
  try {
    let body;
    if (name === "index.html") body = version === 1 ? original : second;
    else if (name === "sw.js") {
      workerFetches++;
      body = version === 1 ? worker : secondWorker;
    } else body = await readFile(path);
    const type =
      {
        ".html": "text/html",
        ".js": "application/javascript",
        ".css": "text/css",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".mp3": "audio/mpeg",
      }[extname(name)] || "application/octet-stream";
    res
      .writeHead(200, {
        "Content-Type": type,
        "Cache-Control": "max-age=600",
        ETag: '"' + hash(body) + '"',
      })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let browser;
try {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(
    executablePath
      ? {
          executablePath,
          args: [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
        }
      : { args: ["--enable-unsafe-swiftshader"] },
  );
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const read = () => page.evaluate(() => JSON.parse(localStorage.hamster));
  const by = (name) => page.getByRole("button", { name }).first();
  await page.goto("http://127.0.0.1:" + server.address().port + base);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.equal(
    await page.evaluate(
      async () => (await navigator.serviceWorker.ready).updateViaCache,
    ),
    "none",
  );
  await by("Nueva partida").tap();
  await by("Empezar nueva partida").tap();
  await by(/Semillero/).tap();
  const r = await page.locator(".board").boundingBox();
  const v = r.width / r.height < 0.94;
  const u = Math.min(r.width / (v ? 8.2 : 16.5), r.height / (v ? 17 : 7.8));
  await page.touchscreen.tap(
    r.x + r.width / 2 + (v ? 0.432 : -1.75) * u,
    r.y + r.height / 2 + (v ? -1.75 : -0.432) * u,
  );
  await by(/Colocar/).tap();
  assert.match(await page.locator(".resources").innerText(), /550/);
  await by("Iniciar").tap();
  await page.waitForTimeout(1000);
  await by("Pausa").tap();
  const fetchesBefore = workerFetches;
  version = 2;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page
    .getByRole("status")
    .filter({ hasText: "Actualización lista" })
    .waitFor({ timeout: 20000 });
  assert(workerFetches > fetchesBefore);
  assert.equal(await page.locator('meta[name="test-release"]').count(), 0);
  await page.waitForTimeout(2000);
  const before = await read();
  assert.equal(before.data.towers.length, 1);
  await by("Guardar y volver al inicio").tap();
  await page
    .locator('meta[name="test-release"]')
    .waitFor({ state: "attached" });
  const after = await read();
  assert.deepEqual(after, before);
  await context.setOffline(true);
  await page.reload();
  await by("Continuar partida").tap();
  await page.waitForSelector(".board canvas");
  assert.equal((await read()).data.towers.length, 1);
  assert.equal(
    await page.locator('meta[name="test-release"]').getAttribute("content"),
    "2",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PWA: cache revalidation, deferred update, saved defense and offline resume OK",
  );
} finally {
  await browser?.close();
  server.close();
}
