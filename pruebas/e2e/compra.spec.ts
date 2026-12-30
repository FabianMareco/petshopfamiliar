import { expect, test } from "@playwright/test";
import { cambiarDocumento, documento, entrarConGoogle, tokenGoogle } from "./apoyo";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const correo = (n: string) => `${n}-${Date.now()}@example.com`;

test("busca «pedigri», agrega, ingresa y confirma; el precio lo pone el servidor", async ({ page }) => {
  await page.goto("/productos");
  await page.getByRole("searchbox").fill("pedigri");
  await expect(page).toHaveURL(/buscar=pedigri/);
  await expect(page.getByRole("status")).toHaveText("2 productos");
  await page.getByRole("button", { name: "Agregar Pedigree Adulto de 21 kg" }).click();
  await page.getByRole("link", { name: /Ver mi pedido/ }).click();
  await expect(page.getByRole("heading", { name: "Tu pedido" })).toBeVisible();
  await page.getByRole("link", { name: "Continuar" }).click();
  await expect(page.getByRole("button", { name: "Ingresar con Google" })).toBeVisible();

  await entrarConGoogle(page, correo("ana"));
  await page.goto("/finalizar");
  await expect(page.getByText("$ 63.000").first()).toBeVisible();
  // Se manipula el carrito guardado con la página ya cargada.
  await page.evaluate(() => {
    const c = JSON.parse(localStorage.getItem("psf-carrito")!);
    c[0].precio = 1;
    localStorage.setItem("psf-carrito", JSON.stringify(c));
    window.dispatchEvent(new StorageEvent("storage", { key: "psf-carrito" }));
  });
  await page.getByLabel("Tu WhatsApp").fill("11 5555 5555");
  await page.getByLabel("Barrio", { exact: true }).selectOption("San Justo");
  await page.getByLabel("Calle y número").fill("Calle Falsa 123");
  await page.getByRole("button", { name: "Confirmar pedido" }).dblclick();
  await page.waitForURL(/\/mis-pedidos\/\w+/);
  await expect(page.getByRole("status").filter({ hasText: "Lo estamos revisando" })).toBeVisible();
  const p = await documento(page.request, `pedidos/${page.url().split("/").pop()}`);
  expect(p.total.integerValue).toBe("63000");
  expect(p.items.arrayValue.values[0].mapValue.fields.precio.integerValue).toBe("63000");

  await page.goto("/mis-pedidos");
  await expect(page.getByRole("button", { name: "Repetir pedido" })).toHaveCount(1);
  await page.getByRole("button", { name: "Repetir pedido" }).click();
  await page.waitForURL("**/carrito");
  await expect(page.getByRole("link", { name: "Pedigree Adulto 21 kg" })).toBeVisible();
});

test("con todo confirmado se transfiere, se sube el comprobante y nadie más lo ve", async ({ page, browser }) => {
  const id = "whiskas-10";
  await cambiarDocumento(page.request, `productos/${id}`, { stock: { integerValue: 50 }, precioRevisado: { booleanValue: true } });
  await entrarConGoogle(page, correo("bruno"));
  await page.goto(`/carrito?c=${id}:2`);
  await expect(page.getByRole("link", { name: "Whiskas 10 kg" })).toBeVisible();
  await page.getByRole("link", { name: "Continuar" }).click();
  await page.getByLabel("Tu WhatsApp").fill("11 5555 5556");
  await page.getByLabel("Barrio", { exact: true }).selectOption("Tapiales");
  await page.getByLabel("Calle y número").fill("Calle Falsa 456");
  await page.getByRole("button", { name: "Confirmar pedido" }).click();
  await page.waitForURL(/\/mis-pedidos\/\w+/);
  const url = page.url();
  await expect(page.getByRole("heading", { name: "Transferí el monto exacto" })).toBeVisible();
  await expect(page.getByText("Te pasamos los datos para transferir por WhatsApp.")).toBeVisible();

  const archivo = page.locator('input[type="file"]');
  await archivo.setInputFiles({ name: "falso.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
  await expect(page.getByRole("alert").filter({ hasText: "Subí una foto" })).toBeVisible();
  await archivo.setInputFiles({ name: "comprobante.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("status").filter({ hasText: "Comprobante en revisión" })).toBeVisible();

  const r = await page.request.post("http://127.0.0.1:8080/v1/projects/demo-petshop/databases/(default)/documents/comercios/petshopfamily:runQuery", {
    headers: { Authorization: "Bearer owner" },
    data: { structuredQuery: { from: [{ collectionId: "comprobantes" }], where: { fieldFilter: { field: { fieldPath: "pedidoId" }, op: "EQUAL", value: { stringValue: url.split("/").pop() } } } } },
  });
  const comprobante = (await r.json())[0].document.name.split("/").pop();
  expect((await page.request.get(`/api/comprobantes/${comprobante}`)).status()).toBe(200);

  const otro = await browser.newPage();
  expect((await otro.request.get(`/api/comprobantes/${comprobante}`)).status()).toBe(404);
  await entrarConGoogle(otro, correo("intruso"));
  expect((await otro.request.get(`/api/comprobantes/${comprobante}`)).status()).toBe(404);
  expect((await otro.goto(url))?.status()).toBe(404);
  await otro.close();

  const token = (await documento(page.request, `pedidos/${url.split("/").pop()}`)).token.stringValue;
  const html = await (await page.request.get(`/seguimiento/${token}`)).text();
  expect(html).toContain("Tapiales");
  for (const privado of ["Calle Falsa", "5555 5556", "Ana Prueba", "bruno-"]) expect(html).not.toContain(privado);
});

test("fuera de zona se cotiza, sin total inventado", async ({ page }) => {
  await entrarConGoogle(page, correo("caro"));
  await page.goto("/carrito?c=dog-chow-20:1");
  await page.getByRole("link", { name: "Continuar" }).click();
  await page.getByLabel("Barrio", { exact: true }).selectOption("Otro barrio");
  await page.getByLabel("¿Cuál?").fill("Morón");
  await expect(page.getByText("A cotizar")).toBeVisible();
  await expect(page.getByText("A confirmar")).toBeVisible();
});

test("el navegador de Instagram recibe instrucciones y el carrito viaja en el enlace", async ({ browser }) => {
  const c = await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0", permissions: ["clipboard-read", "clipboard-write"] });
  const page = await c.newPage();
  await page.goto("/carrito?c=cat-chow-15:3");
  await expect(page.getByRole("link", { name: "Cat Chow 15 kg" })).toBeVisible();
  await page.goto("/finalizar");
  await expect(page.getByRole("heading", { name: "Abrí esta página en tu navegador" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ingresar con Google" })).toHaveCount(0);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("/carrito?c=cat-chow-15:3");
  await expect(page.getByRole("link", { name: "Pedir por WhatsApp" }).first()).toHaveAttribute("href", /wa\.me\/5491151398590\?text=.*Cat%20Chow/);
  await c.close();
});

test("el ingreso exige correo verificado y el mismo origen", async ({ request, baseURL }) => {
  const bueno = await tokenGoogle(request, correo("dora"));
  expect((await request.post("/api/sesion", { data: { idToken: bueno }, headers: { origin: "https://otro.example" } })).status()).toBe(403);
  expect((await request.post("/api/sesion", { data: { idToken: "cualquiera" }, headers: { origin: baseURL! } })).status()).toBe(401);
});
