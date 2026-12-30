import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { CLAVE_LOCAL } from "../../scripts/entorno-local.mjs";

const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const FS = "http://127.0.0.1:8080/v1/projects/demo-petshop/databases/(default)/documents/comercios/petshopfamily";
export { CLAVE_LOCAL };

/** El emulador acepta un ingreso de Google firmado por nadie; el servidor lo valida como a cualquiera. */
export async function tokenGoogle(req: APIRequestContext, correo: string, verificado = true): Promise<string> {
  const id_token = JSON.stringify({ sub: `g-${correo}`, email: correo, email_verified: verificado, name: "Ana Prueba" });
  const r = await req.post(`${AUTH}/accounts:signInWithIdp?key=x`, {
    data: { postBody: `id_token=${encodeURIComponent(id_token)}&providerId=google.com`, requestUri: "http://localhost", returnSecureToken: true, returnIdpCredential: true },
  });
  expect(r.ok()).toBeTruthy();
  return (await r.json()).idToken;
}
export async function entrarConGoogle(page: Page, correo: string) {
  const idToken = await tokenGoogle(page.request, correo);
  const r = await page.request.post("/api/sesion", { data: { idToken }, headers: { origin: new URL(test_base).origin } });
  expect(r.status(), await r.text()).toBe(200);
}
export const test_base = process.env.BASE_E2E ?? "http://localhost:3100";

/** Lee o cambia un documento directo en el emulador, salteando el sitio. */
export async function documento(req: APIRequestContext, ruta: string) {
  return (await (await req.get(`${FS}/${ruta}`, { headers: { Authorization: "Bearer owner" } })).json()).fields;
}
export async function cambiarDocumento(req: APIRequestContext, ruta: string, campos: Record<string, unknown>) {
  const mascara = Object.keys(campos).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const r = await req.patch(`${FS}/${ruta}?${mascara}`, { headers: { Authorization: "Bearer owner" }, data: { fields: campos } });
  expect(r.ok(), await r.text()).toBeTruthy();
}
export async function entrarAlPanel(page: Page, correo = "familia@petshop.local") {
  await page.goto("/panel/ingresar");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(CLAVE_LOCAL);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/panel(\/reparto)?$/);
}
