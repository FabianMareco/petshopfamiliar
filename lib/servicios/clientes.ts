import { z } from "zod";
import { fechasDeConsumo } from "@/lib/dominio/calculos";
import { fechaLocal, sumarDias } from "@/lib/dominio/formato";
import type { Arrepentimiento, Consumo } from "@/lib/dominio/tipos";
import { codigoLegible, type Ctx, exigir, nuevoId } from "./contexto";
import { fecha, id, requerido, telefono, texto } from "./esquemas";
import { clienteNuevo, idPorTelefono } from "./pedidos";

export const kilosEsquema = z.number().positive("Poné los kilos de la bolsa").max(100, "Revisá los kilos");
export const gramosEsquema = z.number().int("Usá gramos enteros").min(5, "Revisá los gramos por día").max(5000, "Revisá los gramos por día");

export const esquemaAviso = z.object({
  nombre: requerido(80, "Decinos tu nombre"),
  telefono,
  productoId: id.nullable(),
  descripcion: requerido(100, "¿Qué alimento compraste?"),
  contenidoKg: kilosEsquema,
  gramosPorDia: gramosEsquema,
  fechaCompra: fecha,
  // Sin tildar la casilla no se guarda nada.
  acepta: z.literal(true, { error: "Marcá la casilla para que podamos escribirte" }),
});

export function conConsumo(consumos: Consumo[], nuevo: Omit<Consumo, "terminaEl" | "avisadoEl">): Consumo[] {
  const { terminaEl } = fechasDeConsumo(nuevo.ultimaCompra, nuevo.contenidoKg, nuevo.gramosPorDia);
  const mismo = (c: Consumo) => (nuevo.productoId ? c.productoId === nuevo.productoId : c.descripcion === nuevo.descripcion);
  return [{ ...nuevo, terminaEl, avisadoEl: null }, ...consumos.filter((c) => !mismo(c))].slice(0, 8);
}

export async function pedirAviso(ctx: Ctx, e: z.output<typeof esquemaAviso>): Promise<{ avisarEl: string }> {
  const hoy = fechaLocal(ctx.ahora);
  exigir(e.fechaCompra <= hoy && e.fechaCompra >= sumarDias(hoy, -365), "Revisá la fecha de compra.");
  const clienteId = idPorTelefono(e.telefono);
  await ctx.almacen.transaccion(async (tx) => {
    const producto = e.productoId ? await tx.leer("productos", e.productoId) : null;
    const ahora = ctx.ahora.toISOString();
    const base = (await tx.leer("clientes", clienteId)) ?? clienteNuevo(clienteId, null, ahora);
    tx.guardar("clientes", clienteId, {
      ...base,
      // El teléfono no está verificado: no se pisan datos que ya cargó la familia.
      nombre: base.nombre || e.nombre,
      telefono: base.telefono || e.telefono,
      aceptaAvisos: true,
      aceptoAvisosEl: ahora,
      consumos: conConsumo(base.consumos, {
        productoId: producto?.id ?? null,
        descripcion: producto?.nombre ?? e.descripcion,
        contenidoKg: e.contenidoKg,
        gramosPorDia: e.gramosPorDia,
        ultimaCompra: e.fechaCompra,
      }),
    });
  });
  return { avisarEl: fechasDeConsumo(e.fechaCompra, e.contenidoKg, e.gramosPorDia).avisarEl };
}

export async function darDeBaja(ctx: Ctx, token: string): Promise<boolean> {
  if (!/^[0-9a-f]{32}$/.test(token)) return false;
  const [c] = await ctx.almacen.listar("clientes", { donde: [["tokenBaja", "==", token]], limite: 1 });
  if (!c) return false;
  await ctx.almacen.actualizar("clientes", c.id, { aceptaAvisos: false });
  return true;
}

export const esquemaEncargo = z.object({
  marca: requerido(60, "¿Qué marca buscás?"),
  tipo: requerido(80, "¿Para perro o gato? ¿Cachorro o adulto?"),
  contenidoKg: kilosEsquema.nullable(),
  nombre: requerido(80, "Decinos tu nombre"),
  telefono,
});
export async function crearEncargo(ctx: Ctx, e: z.output<typeof esquemaEncargo>): Promise<void> {
  const nuevo = nuevoId();
  await ctx.almacen.guardar("encargos", nuevo, {
    id: nuevo,
    marca: e.marca,
    tipo: e.tipo,
    contenidoKg: e.contenidoKg,
    contacto: { nombre: e.nombre, telefono: e.telefono },
    estado: "pendiente",
    creadoEl: ctx.ahora.toISOString(),
  });
}

export const esquemaArrepentimiento = z.object({
  numeroPedido: z.string().trim().toUpperCase().max(20).default(""),
  nombre: requerido(80, "Decinos tu nombre"),
  contacto: requerido(120, "Dejanos un teléfono o un correo"),
  motivo: texto(500).default(""),
});
/** No toca el pedido ni dice si existe: cualquiera puede escribir un número ajeno. La familia lo revisa. */
export async function crearArrepentimiento(ctx: Ctx, e: z.output<typeof esquemaArrepentimiento>): Promise<string> {
  const a: Arrepentimiento = {
    id: nuevoId(),
    codigo: `ARR-${codigoLegible(8)}`,
    ...e,
    estado: "reintegro_pendiente",
    creadoEl: ctx.ahora.toISOString(),
    resueltoEl: null,
  };
  await ctx.almacen.guardar("arrepentimientos", a.id, a);
  return a.codigo;
}
