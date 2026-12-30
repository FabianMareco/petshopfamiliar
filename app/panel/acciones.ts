"use server";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { buscarAccion } from "@/lib/panel/acciones";
import { ErrorDeNegocio, exigir } from "@/lib/servicios/contexto";
import { consumirLimite } from "@/lib/servicios/limites";
import { guardarPublica, leerSubida } from "@/lib/servidor/archivos";
import { autenticacion, hayBase, obtenerAlmacen } from "@/lib/servidor/firebase";
import { ctxPanel } from "@/lib/servidor/panel";
import { huellaIp, resolver, type Resultado } from "@/lib/servidor/pedido";
import { ETIQUETA_CATALOGO, ETIQUETA_SITIO } from "@/lib/servidor/publico";
import { abrirSesion, actorDesdeToken, cerrarSesion, COOKIE_PANEL, sesionPanel } from "@/lib/servidor/sesion";

/** La única puerta de escritura del panel: sesión, rol, validación y recién después la acción. */
export async function ejecutarPanel(nombre: unknown, entrada: unknown): Promise<Resultado<unknown>> {
  try {
    const ctx = await ctxPanel(await sesionPanel());
    const accion = buscarAccion(nombre, ctx.actor.rol);
    const r = await resolver(accion.esquema, entrada, (e) => accion.hacer(ctx, e));
    if (r.ok) {
      if (accion.publica) {
        updateTag(ETIQUETA_CATALOGO);
        updateTag(ETIQUETA_SITIO);
      }
      refresh();
    }
    return r;
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { ok: false, error: e.message, codigo: e.codigo };
    throw e;
  }
}
export async function subirFotoPanel(datos: FormData): Promise<Resultado<string>> {
  return resolver(z.object({}), {}, async () => {
    const ctx = await ctxPanel(await sesionPanel());
    exigir(ctx.actor.rol === "dueno", "Solo puede hacerlo quien administra el negocio.", "sin_permiso");
    const { bytes, tipo } = await leerSubida(datos.get("archivo"), false);
    return guardarPublica(bytes, tipo);
  });
}

const base = process.env.FIREBASE_AUTH_EMULATOR_HOST ? `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
async function identidad(metodo: string, cuerpo: object) {
  const r = await fetch(`${base}/v1/accounts:${metodo}?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), cache: "no-store",
  });
  return { ok: r.ok, datos: (await r.json()) as { idToken?: string } };
}
async function limitar(correo: string, maximo: number) {
  exigir(hayBase, "Falta conectar la base de datos. Mirá el README.", "sin_base");
  const a = await obtenerAlmacen();
  const ahora = new Date();
  const claves = [`panel_ip_${await huellaIp()}`, `panel_correo_${Buffer.from(correo.toLowerCase()).toString("base64url").slice(0, 60)}`];
  await consumirLimite(a, claves[0], 20, 15, ahora);
  await consumirLimite(a, claves[1], maximo, 15, ahora);
  // Solo cuentan los intentos fallidos: entrar bien desde varios celulares no bloquea a nadie.
  return () => Promise.all(claves.map((c) => a.borrar("limites", c)));
}
export async function accionIngresar(entrada: unknown) {
  return resolver(z.object({ correo: z.email("Revisá el correo"), clave: z.string().min(1, "Escribí la contraseña").max(200) }), entrada, async ({ correo, clave }) => {
    const perdonar = await limitar(correo, 8);
    const { ok, datos } = await identidad("signInWithPassword", { email: correo, password: clave, returnSecureToken: true });
    const actor = ok && datos.idToken ? actorDesdeToken(await autenticacion().verifyIdToken(datos.idToken, true)) : null;
    // Un cliente y una contraseña mal escrita reciben la misma respuesta.
    exigir(actor, "El correo o la contraseña no coinciden.", "credenciales");
    await abrirSesion(COOKIE_PANEL, datos.idToken!);
    await perdonar();
    return { rol: actor.rol };
  });
}
export async function accionOlvide(entrada: unknown) {
  return resolver(z.object({ correo: z.email("Escribí tu correo arriba") }), entrada, async ({ correo }) => {
    await limitar(correo, 8);
    // No se cuenta si la cuenta existe.
    await identidad("sendOobCode", { requestType: "PASSWORD_RESET", email: correo }).catch(() => undefined);
  });
}
export async function accionSalir() {
  await cerrarSesion(COOKIE_PANEL);
  redirect("/panel/ingresar");
}
