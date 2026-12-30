import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import type { z } from "zod";
import { type Ctx, ErrorDeNegocio } from "@/lib/servicios/contexto";
import { consumirLimite } from "@/lib/servicios/limites";
import { hayBase, obtenerAlmacen } from "./firebase";

export type Resultado<T = undefined> =
  | { ok: true; datos: T }
  | { ok: false; error: string; codigo: string; campos?: Record<string, string> };

/** La IP se guarda solo como huella, y solo mientras dura el límite. */
export async function huellaIp(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return createHash("sha256").update(`psf|${ip}`).digest("hex").slice(0, 24);
}

/** Todo lo que entra del navegador pasa por acá: valida, ejecuta y traduce los errores. */
export async function resolver<E extends z.ZodType, T>(esquema: E, entrada: unknown, fn: (e: z.output<E>) => Promise<T>): Promise<Resultado<T>> {
  const r = esquema.safeParse(entrada);
  if (!r.success) {
    const campos: Record<string, string> = {};
    for (const i of r.error.issues) campos[i.path.join(".")] ??= i.message;
    return { ok: false, error: r.error.issues[0]?.message ?? "Revisá los datos.", codigo: "invalido", campos };
  }
  try {
    return { ok: true, datos: await fn(r.data) };
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { ok: false, error: e.message, codigo: e.codigo };
    console.error(e);
    return { ok: false, error: "Algo falló de nuestro lado. Probá de nuevo en un rato.", codigo: "interno" };
  }
}

export async function ctxVisitante(accion: string, maximo: number, minutos: number): Promise<Ctx> {
  if (!hayBase) throw new ErrorDeNegocio("Por ahora los pedidos se toman por WhatsApp.", "sin_base");
  const almacen = await obtenerAlmacen();
  const ahora = new Date();
  await consumirLimite(almacen, `${accion}_ip_${await huellaIp()}`, maximo, minutos, ahora);
  return { almacen, ahora, actor: { uid: "visitante", nombre: "Visitante", rol: "cliente" } };
}
