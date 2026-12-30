import { expect, test } from "@playwright/test";
import { CLAVE_LOCAL, entrarAlPanel, entrarConGoogle, tokenGoogle } from "./apoyo";

test("un pedido telefónico se carga y llega entregado, sin salir del celular", async ({ page }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/pedidos/nuevo");
  const nombre = `Marcela ${Date.now()}`;
  await page.getByLabel("¿Qué lleva?").fill("pedigri");
  await page.getByRole("button", { name: /Pedigree Adulto 21/ }).click();
  await page.getByLabel("Cliente").fill(nombre);
  await page.getByRole("textbox", { name: "Teléfono" }).fill(`11${String(Date.now()).slice(-8)}`);
  await page.getByLabel("Barrio").fill("San Justo");
  await page.getByLabel("Calle y número").fill("Calle 123");
  await expect(page.getByText("$ 63.000")).toBeVisible();
  await page.getByRole("button", { name: "Guardar pedido" }).click();
  await page.waitForURL(/pedidos\/[0-9a-f]{32}/);
  await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
  const confirmar = page.getByRole("button", { name: "Confirmar y pedir la transferencia" });
  if (await confirmar.isVisible()) await confirmar.click();
  await expect(page.getByRole("link", { name: "Avisar por WhatsApp" })).toHaveAttribute("href", /63\.000/);
  await page.getByRole("button", { name: "Ya me transfirió" }).click();
  await page.getByRole("button", { name: "Sí, entró" }).click();
  await page.getByRole("button", { name: "Hoy" }).click();
  await expect(page.getByRole("button", { name: "Hoy" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Empezar a preparar" }).click();
  await expect(page.getByRole("button", { name: "Sale a reparto" })).toBeVisible();
  await page.goto("/panel/reparto");
  const tarjeta = page.getByRole("listitem").filter({ hasText: nombre });
  await tarjeta.getByRole("button", { name: "Voy en camino" }).click();
  await tarjeta.getByRole("button", { name: "Entregado" }).click();
  await expect(tarjeta.getByText("Ya está pago")).toBeVisible();
  await expect(tarjeta.getByRole("button", { name: "Entregado" })).toHaveCount(0);
});

test("una marca se aumenta mirando el antes y el después, la página cambia y se deshace", async ({ page }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/productos/aumento");
  await page.getByLabel("Marca").selectOption("Dog Chow");
  await page.getByLabel("¿Cuánto por ciento?").fill("10");
  const fila = page.getByRole("row").nth(1);
  const [, antes, despues] = await fila.getByRole("cell").allTextContents();
  expect(antes).not.toBe(despues);
  await page.getByRole("button", { name: /^Aplicar a/ }).click();
  await expect(page.getByRole("heading", { name: "Listo" })).toBeVisible();
  const precio = () => page.request.get("/api/catalogo").then((r) => r.text());
  const n = despues.replace(/\D/g, "");
  await expect.poll(precio).toContain(`"precio":${n}`);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByLabel("Marca")).toBeVisible();
  await expect.poll(precio).toContain(`"precio":${antes.replace(/\D/g, "")}`);
});

test("reparto entra directo a sus entregas y no recibe costos", async ({ page }) => {
  await entrarAlPanel(page, "reparto@petshop.local");
  await expect(page).toHaveURL(/\/panel\/reparto$/);
  for (const ruta of ["", "/productos", "/numeros", "/ajustes", "/clientes", "/productos/lista"]) {
    await page.goto(`/panel${ruta}`);
    await expect(page).toHaveURL(/\/panel\/reparto$/);
  }
  const html = (await (await page.request.get("/panel/reparto")).text()).toLowerCase();
  for (const palabra of ["costobulto", "costounidad", "ganancia", "margen"]) expect(html).not.toContain(palabra);
});

test("una cuenta de Google no abre el panel, ni con el correo de la familia", async ({ page, baseURL }) => {
  await entrarConGoogle(page, `cliente-${Date.now()}@example.com`);
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/panel\/ingresar$/);
  const idToken = await tokenGoogle(page.request, `otro-${Date.now()}@example.com`);
  await page.request.post("/api/sesion", { data: { idToken }, headers: { origin: baseURL! } });
  const cookies = await page.context().cookies();
  const cliente = cookies.find((c) => c.name === "psf_cliente")!;
  // La misma sesión, puesta a mano en la cookie del panel.
  await page.context().addCookies([{ ...cliente, name: "psf_panel" }]);
  await page.goto("/panel/productos");
  await expect(page).toHaveURL(/\/panel\/ingresar$/);
});

test("la contraseña mal escrita y el correo inexistente responden igual", async ({ page }) => {
  await page.goto("/panel/ingresar");
  for (const correo of ["familia@petshop.local", "nadie@petshop.local"]) {
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill(`${CLAVE_LOCAL}x`);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "El correo o la contraseña no coinciden." })).toBeVisible();
  }
});

test("el kilo no se enciende sin permiso; con permiso se ve en la página y se apaga", async ({ page }) => {
  await entrarAlPanel(page);
  await page.goto("/panel/ajustes#kilo");
  await page.getByRole("button", { name: "Encender" }).click();
  await expect(page.getByText("Marcá que tienen la autorización de SENASA")).toBeVisible();
  expect(await (await page.request.get("/api/catalogo")).text()).not.toContain("precioKilo");
  await page.getByLabel("Tenemos la autorización de SENASA").check();
  await page.getByLabel("Número de la autorización").fill("PRUEBA-1");
  await page.getByLabel("Fecha", { exact: true }).fill("2026-10-01");
  await page.getByRole("button", { name: "Encender" }).click();
  await expect(page.getByRole("button", { name: "Apagar la venta por kilo" })).toBeVisible();
  await expect.poll(async () => (await page.request.get("/api/catalogo")).text()).toMatch(/"precioKilo":\d/);
  await page.getByRole("button", { name: "Apagar la venta por kilo" }).click();
  await expect(page.getByRole("button", { name: "Encender" })).toBeVisible();
  await expect.poll(async () => (await page.request.get("/api/catalogo")).text()).not.toContain("precioKilo");
});
