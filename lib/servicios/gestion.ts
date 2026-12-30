import { z } from "zod";
import { agendaDeFerias } from "@/lib/dominio/ferias";
import { diasEntre, fechaLocal, sumarDias } from "@/lib/dominio/formato";
import { TEXTOS_PIEZAS, TEXTOS_SITIO, TEXTOS_WHATSAPP } from "@/lib/dominio/predeterminados";
import { disponible } from "@/lib/dominio/stock";
import type { Cliente, Consumo, Encargo, Feria, Producto, Reserva, Sitio } from "@/lib/dominio/tipos";
import { DIAS_DE_ANTICIPO } from "@/lib/dominio/calculos";
import { conConsumo, gramosEsquema, kilosEsquema } from "./clientes";
import { type Ctx, exigir, exigirDueno, leerSitio, nuevoId } from "./contexto";
import { especie, fecha, hora, id, monto, requerido, telefono, texto } from "./esquemas";
import { clienteNuevo, idPorTelefono } from "./pedidos";
import { esquemaImagen } from "./productos";

// --- ajustes --------------------------------------------------------------------------------------

const claves = <T extends object>(o: T) => Object.keys(o) as [string, ...string[]];
const textos = (o: object) => z.partialRecord(z.enum(claves(o)), texto(800));

/** Cada pantalla de Ajustes guarda su parte. La venta por kilo no está acá a propósito. */
export const esquemaAjustes = z
  .object({
    logo: esquemaImagen,
    fotoPortada1: esquemaImagen,
    fotoPortada2: esquemaImagen,
    fotoNosotros: esquemaImagen,
    whatsapp: telefono,
    instagram: z.string().trim().regex(/^@?[\w.]{1,30}$/, "Poné solo el usuario").transform((v) => v.replace(/^@/, "")),
    direccion: texto(140).nullable(),
    razonSocial: texto(100).nullable(),
    cuit: z.string().trim().regex(/^\d{2}-?\d{8}-?\d$/, "Son 11 números, por ejemplo 20-12345678-9").nullable(),
    correo: z.email("Revisá el correo").nullable(),
    dataFiscalUrl: z.string().url("Pegá el enlace completo").startsWith("https://", "Tiene que empezar con https://").max(500).nullable(),
    iva: z.number().min(0).max(30).nullable(),
    horarios: z.array(z.object({ dias: requerido(40, "¿Qué días?"), desde: hora, hasta: hora })).min(1).max(7),
    diasReparto: texto(200).nullable(),
    franjas: z.array(requerido(60, "Completá la franja")).min(1).max(8),
    minimoCompra: monto.nullable(),
    gananciaMinima: z.number().min(0).max(90).nullable(),
    redondeo: z.number().int().min(1).max(10000),
    mediosPago: z.object({
      transferencia: z.object({
        alias: z.string().trim().regex(/^[A-Za-z0-9.-]{6,22}$/, "Un alias tiene entre 6 y 22 letras, números, puntos o guiones").nullable(),
        titular: texto(100).nullable(),
        plazoHoras: z.number().int().min(1, "Al menos 1 hora").max(168, "Hasta 7 días"),
      }),
      efectivo: z.boolean(),
    }),
    retiro: z.object({ local: z.boolean(), feria: z.boolean() }),
    zonas: z
      .array(
        z
          .object({ id, barrio: requerido(60, "Poné el barrio"), modo: z.enum(["sin_cargo", "tarifa", "cotizar"]), tarifa: monto.nullable(), nota: texto(200).nullable() })
          .refine((z_) => z_.modo !== "tarifa" || z_.tarifa !== null, { path: ["tarifa"], message: "Falta el precio del envío" }),
      )
      .max(60),
    textos: textos(TEXTOS_SITIO),
    textosWhatsapp: textos(TEXTOS_WHATSAPP),
    textosPiezas: textos(TEXTOS_PIEZAS),
    diasGuardaComprobantes: z.number().int().min(30).max(730),
  })
  .partial()
  .strict();
export async function guardarAjustes(ctx: Ctx, e: z.output<typeof esquemaAjustes>): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const s = await leerSitio(tx);
    const limpio = Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
    tx.guardar("configuracion", "sitio", { ...s, ...limpio } as Sitio);
  });
}
export async function dejarAsi(ctx: Ctx, clave: string): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const s = await leerSitio(tx);
    tx.guardar("configuracion", "sitio", { ...s, dejadosAsi: [...new Set([...s.dejadosAsi, clave])] });
  });
}
export async function minimizarAvisoKilo(ctx: Ctx): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const s = await leerSitio(tx);
    tx.guardar("configuracion", "sitio", { ...s, avisoKiloOcultoHasta: new Date(ctx.ahora.getTime() + 30 * 86_400_000).toISOString() });
  });
}

// --- clientes ---------------------------------------------------------------------------------------

export const esquemaCliente = z.object({
  id: id.nullable(),
  nombre: requerido(80, "Poné el nombre"),
  telefono,
  direcciones: z.array(z.object({ barrio: texto(60), direccion: texto(140), referencia: texto(200) })).max(4),
  mascotas: z.array(z.object({ nombre: requerido(40, "Poné el nombre"), especie })).max(10),
  aceptaAvisos: z.boolean(),
  notas: texto(600),
});
export async function guardarCliente(ctx: Ctx, e: z.output<typeof esquemaCliente>): Promise<{ id: string }> {
  exigirDueno(ctx);
  const clienteId = e.id ?? idPorTelefono(e.telefono);
  await ctx.almacen.transaccion(async (tx) => {
    const ahora = ctx.ahora.toISOString();
    const previo = await tx.leer("clientes", clienteId);
    exigir(!e.id || previo, "Ese cliente ya no existe.", "no_existe");
    exigir(e.id || !previo, "Ya hay un cliente con ese teléfono.", "repetido");
    const base = previo ?? clienteNuevo(clienteId, null, ahora);
    tx.guardar("clientes", clienteId, {
      ...base, ...e, id: clienteId,
      aceptoAvisosEl: e.aceptaAvisos && !base.aceptaAvisos ? ahora : base.aceptoAvisosEl,
    });
  });
  return { id: clienteId };
}
export const esquemaConsumo = z.object({ clienteId: id, productoId: id, gramosPorDia: gramosEsquema, ultimaCompra: fecha, contenidoKg: kilosEsquema });
export async function guardarConsumo(ctx: Ctx, e: z.output<typeof esquemaConsumo>): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const c = await tx.leer("clientes", e.clienteId);
    const p = await tx.leer("productos", e.productoId);
    exigir(c && p, "Ese cliente o producto ya no existe.", "no_existe");
    tx.actualizar("clientes", c.id, { consumos: conConsumo(c.consumos, { productoId: p.id, descripcion: p.nombre, contenidoKg: e.contenidoKg, gramosPorDia: e.gramosPorDia, ultimaCompra: e.ultimaCompra }) });
  });
}
export async function cambiarConsumo(ctx: Ctx, e: { clienteId: string; descripcion: string; hacer: "avisado" | "quitar" }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const c = await tx.leer("clientes", e.clienteId);
    exigir(c, "Ese cliente ya no existe.", "no_existe");
    tx.actualizar("clientes", c.id, {
      consumos: e.hacer === "quitar" ? c.consumos.filter((x) => x.descripcion !== e.descripcion) : c.consumos.map((x) => (x.descripcion === e.descripcion ? { ...x, avisadoEl: ctx.ahora.toISOString() } : x)),
    });
  });
}
export interface ParaAvisar {
  cliente: Pick<Cliente, "id" | "nombre" | "telefono" | "tokenBaja">;
  consumo: Consumo;
  avisarEl: string;
  diasQueQuedan: number;
}
/** Solo quienes aceptaron, desde cinco días antes de que se termine y hasta dos semanas después. */
export function paraAvisar(clientes: Cliente[], hoy: string): ParaAvisar[] {
  return clientes
    .filter((c) => c.aceptaAvisos && c.telefono)
    .flatMap((c) =>
      c.consumos
        .filter((k) => !k.avisadoEl)
        .map((consumo) => ({
          cliente: { id: c.id, nombre: c.nombre, telefono: c.telefono, tokenBaja: c.tokenBaja },
          consumo,
          avisarEl: sumarDias(consumo.terminaEl, -DIAS_DE_ANTICIPO),
          diasQueQuedan: diasEntre(hoy, consumo.terminaEl),
        })),
    )
    .filter((a) => a.avisarEl <= hoy && a.diasQueQuedan >= -14)
    .sort((a, b) => a.diasQueQuedan - b.diasQueQuedan);
}

// --- compras y encargos -----------------------------------------------------------------------------

export function bajoMinimo(productos: Producto[], reservas: Reserva[], ahora: Date) {
  const r = new Map(reservas.map((x) => [x.id, x]));
  return productos.flatMap((p) => {
    const libres = disponible(p, r.get(p.id) ?? null, ahora);
    if (libres === null || p.stockMinimo === null || libres > p.stockMinimo) return [];
    return [{ producto: p, libres, sugerido: Math.max(1, p.stockMinimo * 2 - libres) }];
  });
}
export const esquemaCompra = z.object({
  proveedor: texto(80),
  items: z.array(z.object({ productoId: id.nullable(), encargoId: id.nullable(), descripcion: requerido(140, "Completá el producto"), cantidad: z.number().int().min(1).max(999) })).min(1, "Elegí al menos un producto").max(80),
});
export async function crearCompra(ctx: Ctx, e: z.output<typeof esquemaCompra>): Promise<void> {
  exigirDueno(ctx);
  const nuevo = nuevoId();
  await ctx.almacen.transaccion(async (tx) => {
    const encargos = (await Promise.all(e.items.flatMap((i) => (i.encargoId ? [tx.leer("encargos", i.encargoId)] : [])))).filter((x) => x !== null);
    tx.guardar("compras", nuevo, { id: nuevo, ...e, estado: "pedida", creadaEl: ctx.ahora.toISOString(), recibidaEl: null });
    for (const x of encargos) tx.actualizar("encargos", x.id, { estado: "pedido" });
  });
}
export async function cerrarCompra(ctx: Ctx, e: { id: string; recibida: boolean }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const c = await tx.leer("compras", e.id);
    exigir(c?.estado === "pedida", "Esa compra ya se cerró.", "estado");
    const sumas = new Map<string, number>();
    for (const i of c.items) if (i.productoId) sumas.set(i.productoId, (sumas.get(i.productoId) ?? 0) + i.cantidad);
    const productos = (await Promise.all([...sumas.keys()].map((k) => tx.leer("productos", k)))).filter((x) => x !== null);
    const encargos = (await Promise.all(c.items.flatMap((i) => (i.encargoId ? [tx.leer("encargos", i.encargoId)] : [])))).filter((x) => x !== null);
    tx.actualizar("compras", c.id, { estado: e.recibida ? "recibida" : "cancelada", recibidaEl: e.recibida ? ctx.ahora.toISOString() : null });
    if (e.recibida) for (const p of productos) tx.actualizar("productos", p.id, { stock: (p.stock ?? 0) + sumas.get(p.id)! });
    for (const x of encargos) tx.actualizar("encargos", x.id, { estado: e.recibida ? "llego" : "pendiente" });
  });
}
export async function cambiarEncargo(ctx: Ctx, e: { id: string; estado: Encargo["estado"] }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.actualizar("encargos", e.id, { estado: e.estado });
}

// --- ferias -------------------------------------------------------------------------------------------

export const esquemaFeria = z
  .object({ id: id.nullable(), lugar: requerido(80, "¿Dónde es?"), direccion: texto(140).nullable(), fecha, desde: hora, hasta: hora, nota: texto(200).nullable(), repite: z.literal("semanal").nullable() })
  .refine((f) => f.desde < f.hasta, { path: ["hasta"], message: "Tiene que terminar después de empezar" });
export async function guardarFeria(ctx: Ctx, e: z.output<typeof esquemaFeria>): Promise<{ id: string }> {
  exigirDueno(ctx);
  const feriaId = e.id ?? nuevoId();
  await ctx.almacen.transaccion(async (tx) => {
    const previa = await tx.leer("ferias", feriaId);
    const f: Feria = { ...e, id: feriaId, direccion: e.direccion || null, nota: e.nota || null, suspendidas: previa?.suspendidas ?? [] };
    tx.guardar("ferias", feriaId, f);
  });
  return { id: feriaId };
}
export async function suspenderFeria(ctx: Ctx, e: { id: string; fecha: string; suspender: boolean }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const f = await tx.leer("ferias", e.id);
    exigir(f, "Esa feria ya no existe.", "no_existe");
    const resto = f.suspendidas.filter((x) => x !== e.fecha);
    tx.actualizar("ferias", f.id, { suspendidas: e.suspender ? [...resto, e.fecha].slice(-60) : resto });
  });
}
export { agendaDeFerias };

// --- piezas y arrepentimientos ---------------------------------------------------------------------------

export const esquemaPieza = z.object({ plantilla: z.enum(["oferta", "feria", "llego", "encargo", "horarios", "envio"]), titulo: requerido(140, "Falta el título"), texto: texto(2200), imagen: esquemaImagen, enPortada: z.boolean() });
export async function guardarPieza(ctx: Ctx, e: z.output<typeof esquemaPieza>): Promise<void> {
  exigirDueno(ctx);
  const nuevo = nuevoId();
  await ctx.almacen.guardar("piezas", nuevo, { id: nuevo, ...e, creadaEl: ctx.ahora.toISOString() });
}
export async function resolverArrepentimiento(ctx: Ctx, e: { id: string }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.actualizar("arrepentimientos", e.id, { estado: "resuelto", resueltoEl: ctx.ahora.toISOString() });
}

/** Los comprobantes tienen datos bancarios: se borran a los 90 días de cerrado el pedido. */
export async function limpiarComprobantes(ctx: Ctx, borrarArchivo: (c: import("@/lib/dominio/tipos").ArchivoGuardado) => Promise<void>): Promise<number> {
  const { diasGuardaComprobantes } = await leerSitio(ctx.almacen);
  const corte = new Date(ctx.ahora.getTime() - diasGuardaComprobantes * 86_400_000).toISOString();
  const viejos = await ctx.almacen.listar("comprobantes", { donde: [["subidoEl", "<=", corte]], limite: 20 });
  let borrados = 0;
  for (const c of viejos) {
    const p = await ctx.almacen.leer("pedidos", c.pedidoId);
    const cerrado = !p || (p.estado === "entregado" && (p.entregadoEl ?? "") <= corte) || ((p.estado === "cancelado" || p.estado === "vencido") && p.pago.estado !== "reintegro_pendiente");
    if (!cerrado) continue;
    await borrarArchivo(c.archivo);
    await ctx.almacen.borrar("comprobantes", c.id);
    borrados++;
  }
  return borrados;
}
export const hoyLocal = (ctx: Pick<Ctx, "ahora">) => fechaLocal(ctx.ahora);

/** Pasada una semana, un pedido vencido deja de aparecer entre los abiertos. */
export async function archivarVencidos(ctx: Ctx): Promise<number> {
  const corte = new Date(ctx.ahora.getTime() - 7 * 86_400_000).toISOString();
  const viejos = await ctx.almacen.listar("pedidos", { donde: [["venceEl", "<=", corte]], limite: 20 });
  for (const v of viejos)
    await ctx.almacen.transaccion(async (tx) => {
      const p = await tx.leer("pedidos", v.id);
      if (p?.estado === "esperando_pago" && p.venceEl && p.venceEl <= corte) tx.actualizar("pedidos", p.id, { estado: "vencido", venceEl: null });
    });
  return viejos.length;
}
