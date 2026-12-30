import type { Almacen } from "@/lib/almacen/tipos";
import { FRACCIONADO_INICIAL, SITIO_INICIAL } from "@/lib/dominio/predeterminados";
import type { Fraccionado, Rol, Sitio } from "@/lib/dominio/tipos";

export interface Actor {
  uid: string;
  nombre: string;
  rol: Rol | "cliente";
}
export interface Ctx {
  almacen: Almacen;
  ahora: Date;
  actor: Actor;
}

/** Un problema que se le puede contar tal cual a quien está usando la pantalla. */
export class ErrorDeNegocio extends Error {
  constructor(
    mensaje: string,
    readonly codigo: string = "invalido",
  ) {
    super(mensaje);
    this.name = "ErrorDeNegocio";
  }
}
export function exigir(condicion: unknown, mensaje: string, codigo?: string): asserts condicion {
  if (!condicion) throw new ErrorDeNegocio(mensaje, codigo);
}
export function exigirDueno(ctx: Ctx) {
  exigir(ctx.actor.rol === "dueno", "Solo puede hacerlo quien administra el negocio.", "sin_permiso");
}

type Lector = Pick<Almacen, "leer">;
export async function leerSitio(l: Lector): Promise<Sitio> {
  const s = (await l.leer("configuracion", "sitio")) as Sitio | null;
  return s ? { ...SITIO_INICIAL, ...s } : SITIO_INICIAL;
}
export async function leerFraccionado(l: Lector): Promise<Fraccionado> {
  return ((await l.leer("configuracion", "fraccionado")) as Fraccionado | null) ?? FRACCIONADO_INICIAL;
}

export function nuevoId(): string {
  return crypto.randomUUID().replaceAll("-", "");
}
/** Sin letras que se confundan al dictarlo por teléfono. */
export function codigoLegible(largo: number): string {
  const letras = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint8Array(largo))].map((b) => letras[b % letras.length]).join("");
}
