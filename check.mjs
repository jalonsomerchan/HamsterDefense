import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const browser = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({
      args: ["--enable-unsafe-swiftshader"],
    });
for (const [width, height] of [
  [1366, 768],
  [390, 844],
  [820, 1180],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 1000,
  });
  page.setDefaultTimeout(3500);
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto(process.env.URL || "http://localhost:5175/");
  await page.waitForSelector("canvas");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/tmp/p" + width + ".png" });
  const tap = async (l) => (width < 1000 ? l.tap() : l.click());
  const by = (t) => page.getByRole("button", { name: t }).first();
  assert.equal(await by(/Continuar partida/).count(), 0);
  await tap(by("Elegir mapa"));
  assert.ok(await by(/2. Huerto/).isDisabled());
  await tap(by("Estilo libre"));
  assert.ok(await by(/2. Huerto/).isDisabled());
  await tap(by("Cerrar"));
  await tap(by("Nueva partida"));
  await tap(by("Empezar nueva partida"));
  assert.ok(await by(/Burbuja/).isDisabled());
  await tap(by(/Semillero/));
  const r = await page.locator(".board").boundingBox(),
    v = r.width / r.height < 0.94;
  const u = Math.min(r.width / (v ? 8.2 : 16.5), r.height / (v ? 17 : 7.8));
  const x = r.x + r.width / 2 + (v ? 0.432 : -1.75) * u,
    y = r.y + r.height / 2 + (v ? -1.75 : -0.432) * u;
  const tile = () =>
    width < 1000 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
  await tile();
  console.log(width, await page.locator(".context").innerText());
  await tap(by(/Colocar/));
  assert.match(await page.locator(".resources").innerText(), /550/);
  await tile();
  await tap(by(/Doble objetivo/));
  await tap(by("Cancelar"));
  await tap(by("Iniciar"));
  await tap(by("Velocidad"));
  await page.waitForTimeout(2000);
  await tap(by("Pausa"));
  await tap(by("Continuar"));
  await page.reload();
  await by("Continuar partida").waitFor();
  await page.screenshot({ path: "/tmp/home" + width + ".png" });
  await tap(by("Nueva partida"));
  await tap(by("Empezar nueva partida"));
  await tap(by("Cancelar"));
  await tap(by("Continuar partida"));
  assert.match(await page.locator(".resources").innerText(), /4\d\d/);
  // Restore a save just before the final tick of the campaign objective.
  await tap(by("Pausa"));
  await tap(by("Guardar y volver al inicio"));
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.hamster);
    Object.assign(save.data, {
      round: 10,
      experience: 9,
      queue: [],
      spawned: 0,
      enemies: [],
      running: true,
      auto: true,
    });
    localStorage.hamster = JSON.stringify(save);
  });
  await page.reload();
  await tap(by("Continuar partida"));
  await by("Seguir sin fin").waitFor();
  await page.reload();
  await tap(by("Continuar partida"));
  await tap(by("Seguir sin fin"));
  assert.ok(await by(/Burbuja/).isEnabled());
  assert.match(await page.locator(".wave").innerText(), /11\/∞/);
  await tap(by(/primer sendero/i));
  await tap(by("Estilo libre"));
  await page.screenshot({ path: "/tmp/list" + width + ".png" });
  await tap(by(/2. Huerto/));
  await tap(by(/Empezar nueva/));
  await tap(by(/Empezar en Huerto/));
  assert.match(await page.locator(".wave").innerText(), /1\/∞/);
  await tap(by("Pausa"));
  await tap(by("Guardar y volver al inicio"));
  await tap(by("Continuar partida"));
  if (process.env.OFFLINE) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector(".board canvas");
    await tap(by("Continuar partida"));
    assert.match(await page.locator(".location").innerText(), /Huerto/);
  }
  await page.close();
}
await browser.close();
