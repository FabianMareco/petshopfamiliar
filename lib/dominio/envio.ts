import { normalizar } from "./formato";
import type { TipoEntrega, Zona } from "./tipos";

export function buscarZona(zonas: Zona[], barrio: string): Zona | null {
  const buscado = normalizar(barrio);
  if (!buscado) return null;
  return zonas.find((z) => normalizar(z.barrio) === buscado) ?? null;
}
/** Pesos, o null si hay que cotizarlo. Un barrio desconocido nunca recibe un número inventado. */
export function calcularEnvio(zonas: Zona[], tipo: TipoEntrega, barrio: string): number | null {
  if (tipo !== "envio") return 0;
  const zona = buscarZona(zonas, barrio);
  if (!zona || zona.modo === "cotizar") return null;
  if (zona.modo === "sin_cargo") return 0;
  return zona.tarifa;
}
