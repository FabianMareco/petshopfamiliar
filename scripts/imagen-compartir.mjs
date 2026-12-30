// Rehace app/opengraph-image.png y app/apple-icon.png con las letras y la bolsa del sitio.
// Uso, con el sitio abierto: node scripts/imagen-compartir.mjs http://localhost:3000
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto(`${base}/una-direccion-que-no-existe`);
await p.waitForTimeout(1500); // que React termine antes de cambiar la página
await p.evaluate(() => {
  const dibujo = [...document.querySelectorAll("main [aria-hidden=true] svg")].at(-1).outerHTML;
  document.body.innerHTML = `<div style="width:1200px;height:630px;background:var(--color-nube);color:var(--color-tinta);display:grid;grid-template-columns:1fr 330px;gap:40px;align-items:center;padding:60px 80px;box-sizing:border-box">
    <div><p style="font:700 40px var(--fuente-titulo)">Pet Shop Family</p>
    <p style="font:700 104px/.96 var(--fuente-titulo);letter-spacing:-.035em;margin:28px 0 32px">¿Queda poca comida? Te la llevamos</p>
    <p style="font:400 34px/1.3 var(--fuente-texto)">Alimento para perros y gatos en Lomas del Mirador y alrededores</p></div>
    <div id="d">${dibujo}</div></div>`;
});
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "app/opengraph-image.png" });
await p.setViewportSize({ width: 180, height: 180 });
await p.setContent(`<style>body{margin:0}svg{width:180px;height:180px;display:block}</style>${readFileSync("app/icon.svg", "utf8")}`);
await p.screenshot({ path: "app/apple-icon.png" });
await b.close();
