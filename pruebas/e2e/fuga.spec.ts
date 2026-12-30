import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { entrarAlPanel } from "./apoyo";

const PROHIBIDAS = /costo|ganancia|margen|precioLeido|notaInterna/i;
const PUBLICAS = ["/", "/productos", "/envios", "/ferias", "/nosotros", "/carrito", "/finalizar", "/mis-pedidos", "/terminos", "/privacidad", "/arrepentimiento", "/seguimiento/no-existe", "/baja/no-existe", "/no-existe", "/sitemap.xml", "/robots.txt"];
const PRIVADO = "data/costos.privado.json";
const reales = existsSync(PRIVADO) ? (JSON.parse(readFileSync(PRIVADO, "utf8")) as { costos: { costoBulto: number }[] }).costos.map((c) => String(c.costoBulto)).filter((n) => !n.endsWith("00")) : [];
const filtra = (texto: string) => texto.match(PROHIBIDAS)?.[0] ?? reales.find((n) => new RegExp(`\\b${n}\\b`).test(texto)) ?? null;

test("nada de lo público contiene costos: HTML, datos de navegación ni JavaScript", async ({ page, request }) => {
  test.setTimeout(60_000);
  const mapa = await (await request.get("/sitemap.xml")).text();
  const fichas = [...mapa.matchAll(/<loc>[^<]*?(\/productos\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(fichas.length).toBeGreaterThan(20);
  const vistas = new Set<string>();
  const hallazgos: string[] = [];
  // El programa sabe leer un precio por kilo; lo que no puede llegar mientras esté apagado es el dato.
  const mirar = (de: string, texto: string) => { const f = filtra(texto) ?? (de.endsWith(".js") ? null : (texto.match(/precioKilo/)?.[0] ?? null)); if (f) hallazgos.push(`${de}: ${f}`); };
  const scripts = new Set<string>();
  for (const ruta of [...PUBLICAS, ...fichas]) {
    const html = await (await request.get(ruta)).text();
    mirar(ruta, html);
    for (const m of html.matchAll(/\/_next\/static\/[^"'\\ )]+\.js/g)) scripts.add(m[0]);
    mirar(`${ruta} (rsc)`, await (await request.get(ruta, { headers: { RSC: "1" } })).text());
    vistas.add(ruta);
  }
  // Lo que recién se pide al usar la página, como el ingreso con Google.
  page.on("request", (r) => { const u = new URL(r.url()); if (u.pathname.endsWith(".js") && u.pathname.startsWith("/_next/")) scripts.add(u.pathname); });
  for (const r of ["/", "/productos", "/finalizar", "/mis-pedidos"]) { await page.goto(r); await page.waitForTimeout(400); }
  for (const s of scripts) mirar(s, await (await request.get(s)).text());
  expect(scripts.size).toBeGreaterThan(5);
  expect(hallazgos).toEqual([]);
});
test("la prueba de fuga sabe encontrar una fuga", async ({ page }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/productos");
  expect(filtra(await page.content())).not.toBeNull();
});
test("la demo no toca el servidor ni muestra datos del negocio", async ({ page, request }) => {
  const pedidos: string[] = [];
  page.on("request", (r) => { if (r.method() !== "GET" || r.url().includes("/api/")) pedidos.push(`${r.method()} ${r.url()}`); });
  await page.goto("/demo");
  await expect(page.getByText("Demostración con datos inventados")).toBeVisible();
  await page.goto("/demo/productos");
  await expect(page.getByText("Trote Adulto").first()).toBeVisible();
  const texto = await page.locator("body").innerText();
  for (const real of ["51398590", "petshopfamily322", "Pedigree", "Whiskas", "Old Prince"]) expect(texto).not.toContain(real);
  // Un cambio funciona y sigue ahí al pasar de pantalla.
  await page.goto("/demo/ferias");
  await page.getByRole("button", { name: /^Suspender la del/ }).first().click();
  await expect(page.getByText("Suspendida en la página")).toBeVisible();
  expect(pedidos).toEqual([]);
  const html = await (await request.get("/demo")).text();
  const js = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\ )]+\.js/g)].map((m) => m[0]))];
  for (const s of js) { const t = await (await request.get(s)).text(); expect(reales.find((n) => new RegExp(`\\b${n}\\b`).test(t)) ?? null).toBeNull(); expect(t).not.toContain("Pedigree"); }
});
test("arrepentimiento sin cuenta: da un código y aparece en el panel", async ({ page }) => {
  const nombre = `Rita ${Date.now()}`;
  await page.goto("/");
  await page.getByRole("link", { name: "Botón de arrepentimiento" }).click();
  await page.waitForURL("**/arrepentimiento");
  await page.getByLabel("Tu nombre").fill(nombre);
  await page.getByLabel("Teléfono o correo").fill("11 5555 8888");
  await page.getByRole("button", { name: "Cancelar mi compra" }).click();
  const codigo = await page.getByText(/^ARR-[A-Z0-9]{8}$/).textContent();
  await entrarAlPanel(page);
  await expect(page.getByText(codigo!)).toBeVisible();
});
test("un 404 responde 404 y ayuda a seguir", async ({ page }) => {
  expect((await page.goto("/no-existe"))?.status()).toBe(404);
  await page.getByRole("searchbox").fill("whiskas");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/productos\?buscar=whiskas/);
  await expect(page.getByRole("searchbox")).toHaveValue("whiskas");
});
