import type { z } from "zod";
import { ErrorDeNegocio } from "./contexto";

export type Resultado<T = undefined> =
  | { ok: true; datos: T }
  | { ok: false; error: string; codigo: string; campos?: Record<string, string> };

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
