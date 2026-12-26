import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage();
p.setDefaultTimeout(5000);
await p.goto((process.env.URL || "http://localhost:5175/") + "?editor");
await p.getByText("Limpiar").click();
const cell = (i) => p.locator("g").nth(i).click();
await cell(15);
await cell(36);
await p.getByText("Despensa", { exact: true }).click();
await cell(44);
await p.getByText("Mapa válido").waitFor();
const [file] = await Promise.all([
  p.waitForEvent("download"),
  p.getByText("Exportar JSON").click(),
]);
if (file.suggestedFilename() !== "mapa.json")
  throw Error("Exportación inválida");
await p.getByText("Probar mapa").click();
await p.waitForSelector("canvas");
await browser.close();
