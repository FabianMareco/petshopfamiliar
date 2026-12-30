import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { cambiarDocumento, entrarAlPanel } from "./apoyo";

const CARPETA = process.env.CARPETA_PIEZAS;
async function bajar(page: Page, nombre: string) {
  await page.waitForTimeout(350);
  await expect(page.getByText("No pudimos armar la imagen")).toHaveCount(0);
  // Un lienzo vacío también se descarga: se comprueba que haya fondo y varios colores.
  const colores = await page.locator("canvas").evaluate((l: HTMLCanvasElement) => {
    const d = l.getContext("2d")!.getImageData(0, 0, l.width, l.height).data;
    const vistos = new Set<string>();
    for (let i = 0; i < d.length; i += 4 * 997) vistos.add(`${d[i]},${d[i + 1]},${d[i + 2]},${d[i + 3]}`);
    return { vistos: vistos.size, opaco: d[3] === 255 };
  });
  expect(colores.opaco).toBe(true);
  expect(colores.vistos).toBeGreaterThan(5);
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar" }).click()]);
  const b = await readFile((await d.path())!);
  if (CARPETA) await d.saveAs(`${CARPETA}/${nombre}.png`);
  // Ancho y alto salen de la cabecera del PNG.
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), huella: createHash("sha256").update(b).digest("hex") };
}
test("seis plantillas en dos formatos, siempre a tamaño real", async ({ page }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/piezas");
  for (const p of ["Oferta", "Feria", "Llegó mercadería", "Por pedido", "Horarios", "Envío sin cargo"]) {
    await page.getByText(p, { exact: true }).first().click();
    if (p === "Llegó mercadería") for (const n of ["Pedigree Adulto 21 kg", "Whiskas 10 kg", "Raza Gato Pollo y Leche 15 kg"]) await page.getByRole("button", { name: n }).click();
    for (const [f, alto] of [["Historia", 1920], ["Publicación", 1350]] as const) {
      await page.getByText(f, { exact: true }).click();
      expect(await bajar(page, `${p}-${f}`)).toMatchObject({ ancho: 1080, alto });
    }
  }
});
test("la nitidez no depende de la pantalla y el precio entra con cuatro a siete cifras", async ({ page, browser }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/piezas");
  const simple = await bajar(page, "densidad-1");
  const c = await browser.newContext({ deviceScaleFactor: 3, viewport: { width: 380, height: 800 }, storageState: await page.context().storageState() });
  const densa = await c.newPage();
  await densa.goto("/panel/piezas");
  expect((await bajar(densa, "densidad-3")).huella).toBe(simple.huella);
  await c.close();
  const id = "poopy-pets-15";
  try {
    for (const n of [1500, 98500, 125000, 1250000]) {
      await cambiarDocumento(page.request, `productos/${id}`, { precio: { integerValue: n } });
      await page.goto("/panel/piezas");
      await page.getByLabel("Producto").selectOption(id);
      await expect(page.getByLabel("Texto para acompañar")).toHaveValue(new RegExp(n.toLocaleString("es-AR").replace(/\./g, "\\.")));
      await bajar(page, `precio-${n}`);
    }
  } finally {
    await cambiarDocumento(page.request, `productos/${id}`, { precio: { integerValue: 15000 } });
  }
});
