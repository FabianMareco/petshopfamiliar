import "server-only";
import type { DecodedIdToken } from "firebase-admin/auth";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Rol } from "@/lib/dominio/tipos";
import type { Actor } from "@/lib/servicios/contexto";
import { autenticacion, hayBase } from "./firebase";

export const COOKIE_CLIENTE = "psf_cliente";
export const COOKIE_PANEL = "psf_panel";
const DIAS_CLIENTE = 14;
const DIAS_PANEL = 7;

export interface SesionCliente {
  uid: string;
  email: string;
  nombre: string;
}

/**
 * La identidad se decide por cómo entró, no solo por quién es: Firebase une en una misma cuenta
 * el correo con contraseña y el de Google. Si alcanzara con el rol, un ingreso con Google abriría el panel.
 */
export function clienteDesdeToken(t: DecodedIdToken): SesionCliente | null {
  if (t.firebase.sign_in_provider !== "google.com" || !t.email || !t.email_verified) return null;
  return { uid: t.uid, email: t.email, nombre: String(t.name ?? "") };
}
export function actorDesdeToken(t: DecodedIdToken): Actor | null {
  if (t.firebase.sign_in_provider !== "password") return null;
  const rol = t.rol as Rol | undefined;
  if (rol !== "dueno" && rol !== "reparto") return null;
  return { uid: t.uid, nombre: String(t.name || t.email || "Familia"), rol };
}

async function leerCookie(nombre: string): Promise<DecodedIdToken | null> {
  if (!hayBase) return null;
  const valor = (await cookies()).get(nombre)?.value;
  if (!valor) return null;
  try {
    // El segundo parámetro comprueba que la cuenta siga activa y la sesión no se haya revocado.
    return await autenticacion().verifySessionCookie(valor, true);
  } catch {
    return null;
  }
}
export const sesionCliente = cache(async () => {
  const t = await leerCookie(COOKIE_CLIENTE);
  return t && clienteDesdeToken(t);
});
export const sesionPanel = cache(async () => {
  const t = await leerCookie(COOKIE_PANEL);
  return t && actorDesdeToken(t);
});

export async function abrirSesion(nombre: typeof COOKIE_CLIENTE | typeof COOKIE_PANEL, idToken: string) {
  const dias = nombre === COOKIE_PANEL ? DIAS_PANEL : DIAS_CLIENTE;
  const valor = await autenticacion().createSessionCookie(idToken, { expiresIn: dias * 86_400_000 });
  (await cookies()).set(nombre, valor, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && !process.env.FIREBASE_AUTH_EMULATOR_HOST,
    sameSite: "lax",
    path: "/",
    maxAge: dias * 86_400,
  });
}
export async function cerrarSesion(nombre: typeof COOKIE_CLIENTE | typeof COOKIE_PANEL) {
  (await cookies()).delete(nombre);
}
