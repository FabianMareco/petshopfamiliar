// Uso: node pruebas/captura.mjs <carpeta> <base> ruta[:nombre] ...
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");
const [, , carpeta, base, ...rutas] = process.argv;
mkdirSync(carpeta, { recursive: true });
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const cookies = process.env.COOKIES ? JSON.parse(process.env.COOKIES) : [];
await Promise.all([380, 1440].map(async (w) => {
  const c = await b.newContext({ viewport: { width: w, height: w === 380 ? 800 : 900 }, deviceScaleFactor: Number(process.env.ESCALA ?? 1), locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" });
  if (cookies.length) await c.addCookies(cookies);
  const p = await c.newPage();
  p.on("console", (m) => m.type() === "error" && console.log(w, "consola:", m.text().slice(0, 300)));
  p.on("pageerror", (e) => console.log(w, "error:", e.message.slice(0, 300)));
  for (const r of rutas) {
    const [ruta, nombre = ruta.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "inicio"] = r.split("::");
    await p.goto(base + ruta, { waitUntil: "load", timeout: 15000 });
    await p.waitForTimeout(600);
    const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
    if (ancho > w) console.log(`DESBORDE ${ruta} a ${w}: ${ancho}`);
    await p.screenshot({ path: `${carpeta}/${nombre}-${w}.png`, fullPage: process.env.COMPLETA !== "0" });
  }
  await c.close();
}));
await b.close();
