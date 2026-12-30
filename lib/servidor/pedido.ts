import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { type Ctx, ErrorDeNegocio } from "@/lib/servicios/contexto";
import { consumirLimite } from "@/lib/servicios/limites";
import { hayBase, obtenerAlmacen } from "./firebase";

export { resolver, type Resultado } from "@/lib/servicios/resolver";

/** La IP se guarda solo como huella, y solo mientras dura el límite. */
export async function huellaIp(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return createHash("sha256").update(`psf|${ip}`).digest("hex").slice(0, 24);
}

export async function ctxVisitante(accion: string, maximo: number, minutos: number): Promise<Ctx> {
  if (!hayBase) throw new ErrorDeNegocio("Por ahora los pedidos se toman por WhatsApp.", "sin_base");
  const almacen = await obtenerAlmacen();
  const ahora = new Date();
  await consumirLimite(almacen, `${accion}_ip_${await huellaIp()}`, maximo, minutos, ahora);
  return { almacen, ahora, actor: { uid: "visitante", nombre: "Visitante", rol: "cliente" } };
}
