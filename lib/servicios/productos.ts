import type { Transaccion } from "@/lib/almacen/tipos";
import { conAumento, costoPorUnidad } from "@/lib/dominio/calculos";
import { aSlug, fechaLocal } from "@/lib/dominio/formato";
import type { CambioDePrecio, Costo, Fraccionado, Producto } from "@/lib/dominio/tipos";
import { z } from "zod";
import { type Ctx, exigir, exigirDueno, leerFraccionado, leerSitio, nuevoId } from "./contexto";
import { especie, fecha, id, monto, requerido, texto } from "./esquemas";
import { kilosEsquema } from "./clientes";

const url = z.string().max(500).regex(/^(https:\/\/res\.cloudinary\.com\/|\/api\/archivos\/|blob:|data:image\/)/, "Subí la foto desde acá").nullable();
export const esquemaImagen = url;

export const esquemaProducto = z.object({
  id: id.nullable(),
  nombre: requerido(80, "Poné el nombre"),
  marca: texto(60).nullable(),
  categoria: z.enum(["alimento", "piedras"]),
  especie: especie.nullable(),
  etapa: z.enum(["cachorro", "adulto", "senior"]).nullable(),
  contenidoKg: kilosEsquema,
  precio: monto.nullable(),
  costoBulto: monto.nullable(),
  unidadesPorBulto: z.number().int().min(1).max(200),
  precioKilo: monto.nullable(),
  proveedor: texto(80).nullable(),
  stock: z.number().int().min(0).max(9999).nullable(),
  stockMinimo: z.number().int().min(0).max(9999).nullable(),
  disponibilidad: z.enum(["en_stock", "por_pedido", "consultar"]),
  imagen: esquemaImagen,
  publicado: z.boolean(),
  notaInterna: texto(300).nullable(),
});

function anotar(tx: Transaccion, ctx: Ctx, d: Omit<CambioDePrecio, "id" | "usuario" | "fecha" | "deshecho">) {
  const nuevo = nuevoId();
  tx.guardar("historialPrecios", nuevo, { ...d, id: nuevo, usuario: ctx.actor.nombre, fecha: ctx.ahora.toISOString(), deshecho: false });
}

export async function guardarProducto(ctx: Ctx, e: z.output<typeof esquemaProducto>): Promise<{ id: string }> {
  exigirDueno(ctx);
  const ahora = ctx.ahora.toISOString();
  const base = aSlug(`${e.nombre} ${String(e.contenidoKg).replace(".", "-")} kg`);
  const mismoSlug = e.id ? [] : await ctx.almacen.listar("productos", { donde: [["slug", "==", base]], limite: 1 });
  const productoId = e.id ?? `${base}-${nuevoId().slice(0, 5)}`;
  return ctx.almacen.transaccion(async (tx) => {
    const previo = e.id ? await tx.leer("productos", e.id) : null;
    exigir(!e.id || previo, "Ese producto ya no existe.", "no_existe");
    const costoPrevio = await tx.leer("costos", productoId);
    const costoUnidad = e.costoBulto === null ? null : costoPorUnidad(e.costoBulto, e.unidadesPorBulto);
    const cambioPrecio = previo?.precio !== e.precio;
    const p: Producto = {
      id: productoId,
      // La dirección no cambia al renombrar: hay enlaces compartidos dando vueltas.
      slug: previo?.slug ?? (mismoSlug.length ? productoId : base),
      nombre: e.nombre,
      marca: e.marca || null,
      categoria: e.categoria,
      especie: e.especie,
      etapa: e.etapa,
      contenidoKg: e.contenidoKg,
      precio: e.precio,
      precioModo: e.precio === null ? "consultar" : "mostrar",
      precioLeido: e.precio === null ? (previo?.precioLeido ?? null) : null,
      precioRevisado: e.precio !== null && (cambioPrecio || (previo?.precioRevisado ?? true)),
      precioActualizadoEl: cambioPrecio && e.precio !== null ? ahora : (previo?.precioActualizadoEl ?? null),
      notaInterna: e.notaInterna || null,
      stock: e.stock,
      stockMinimo: e.stockMinimo,
      disponibilidad: e.disponibilidad,
      imagen: e.imagen,
      publicado: e.publicado,
    };
    tx.guardar("productos", productoId, p);
    if (e.costoBulto !== null && costoUnidad !== null) {
      tx.guardar("costos", productoId, {
        productoId,
        costoBulto: e.costoBulto,
        unidadesPorBulto: e.unidadesPorBulto,
        costoUnidad,
        precioKilo: e.precioKilo,
        proveedor: e.proveedor || null,
        nota: costoPrevio?.nota ?? null,
        actualizadoEl: costoPrevio?.costoUnidad === costoUnidad ? costoPrevio.actualizadoEl : ahora,
      });
    }
    if (previo && (cambioPrecio || (costoPrevio?.costoUnidad ?? null) !== costoUnidad)) {
      anotar(tx, ctx, { productoId, nombre: e.nombre, antes: previo.precio, despues: e.precio, costoAntes: costoPrevio?.costoUnidad ?? null, costoDespues: costoUnidad, loteId: null, descripcion: "Editado a mano" });
    }
    return { id: productoId };
  });
}

export async function confirmarPrecio(ctx: Ctx, e: { id: string; precio: number }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const p = await tx.leer("productos", e.id);
    exigir(p, "Ese producto ya no existe.", "no_existe");
    const costo = await tx.leer("costos", e.id);
    tx.actualizar("productos", e.id, { precio: e.precio, precioModo: "mostrar", precioLeido: null, precioRevisado: true, precioActualizadoEl: ctx.ahora.toISOString() });
    if (p.precio !== e.precio) {
      const c = costo?.costoUnidad ?? null;
      anotar(tx, ctx, { productoId: p.id, nombre: p.nombre, antes: p.precio, despues: e.precio, costoAntes: c, costoDespues: c, loteId: null, descripcion: "Precio revisado" });
    }
  });
}
export async function cambiarStock(ctx: Ctx, e: { id: string; stock: number | null }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.actualizar("productos", e.id, { stock: e.stock });
}

export interface RenglonAumento {
  id: string;
  nombre: string;
  contenidoKg: number;
  antes: number;
  despues: number;
  costoAntes: number | null;
  costoDespues: number | null;
}
/** La misma cuenta arma la vista previa y el cambio definitivo. */
export function planAumento(
  productos: Pick<Producto, "id" | "nombre" | "contenidoKg" | "marca" | "precio">[],
  costos: Map<string, Pick<Costo, "costoUnidad" | "costoBulto" | "unidadesPorBulto">>,
  e: { marca: string; porcentaje: number; redondeo: number; conCosto: boolean },
): RenglonAumento[] {
  return productos
    .filter((p) => p.marca === e.marca && p.precio !== null)
    .map((p) => {
      const c = costos.get(p.id);
      const costoAntes = c?.costoUnidad ?? null;
      const costoDespues = c && e.conCosto ? costoPorUnidad(Math.round(c.costoBulto * (1 + e.porcentaje / 100)), c.unidadesPorBulto) : costoAntes;
      return { id: p.id, nombre: p.nombre, contenidoKg: p.contenidoKg, antes: p.precio!, despues: conAumento(p.precio!, e.porcentaje, e.redondeo), costoAntes, costoDespues };
    });
}
export const esquemaAumento = z.object({
  marca: requerido(60, "Elegí una marca"),
  porcentaje: z.number().min(-50, "Hasta 50 % de baja").max(200, "Hasta 200 %").refine((n) => n !== 0, "Poné un porcentaje"),
  conCosto: z.boolean(),
  /** Los precios que se vieron en la vista previa. Si alguno cambió, no se aplica nada. */
  vistos: z.record(id, monto),
});
export async function aplicarAumento(ctx: Ctx, e: z.output<typeof esquemaAumento>): Promise<{ loteId: string; cantidad: number }> {
  exigirDueno(ctx);
  const deLaMarca = await ctx.almacen.listar("productos", { donde: [["marca", "==", e.marca]] });
  const loteId = nuevoId();
  return ctx.almacen.transaccion(async (tx) => {
    const { redondeo } = await leerSitio(tx);
    const productos = (await Promise.all(deLaMarca.map((p) => tx.leer("productos", p.id)))).flatMap((p) => p ?? []);
    const costos = new Map((await Promise.all(productos.map((p) => tx.leer("costos", p.id)))).flatMap((c) => (c ? [[c.productoId, c] as const] : [])));
    const plan = planAumento(productos, costos, { ...e, redondeo });
    exigir(plan.length > 0, "Esa marca no tiene productos con precio.", "vacio");
    exigir(
      plan.length === Object.keys(e.vistos).length && plan.every((r) => e.vistos[r.id] === r.antes),
      "Un precio cambió mientras lo mirabas. Revisá la lista de nuevo.",
      "cambio",
    );
    const ahora = ctx.ahora.toISOString();
    for (const r of plan) {
      tx.actualizar("productos", r.id, { precio: r.despues, precioActualizadoEl: ahora });
      const c = costos.get(r.id);
      if (c && r.costoDespues !== null && r.costoDespues !== r.costoAntes)
        tx.actualizar("costos", r.id, { costoUnidad: r.costoDespues, costoBulto: Math.round(c.costoBulto * (1 + e.porcentaje / 100)), actualizadoEl: ahora });
      anotar(tx, ctx, { productoId: r.id, nombre: r.nombre, antes: r.antes, despues: r.despues, costoAntes: r.costoAntes, costoDespues: r.costoDespues, loteId, descripcion: `${e.marca} ${e.porcentaje > 0 ? "+" : ""}${String(e.porcentaje).replace(".", ",")} %` });
    }
    return { loteId, cantidad: plan.length };
  });
}
/** Vuelve atrás un aumento. Lo que se editó después a mano no se toca. */
export async function deshacerAumento(ctx: Ctx, loteId: string): Promise<{ vueltos: number; salteados: string[] }> {
  exigirDueno(ctx);
  const cambios = await ctx.almacen.listar("historialPrecios", { donde: [["loteId", "==", loteId]] });
  return ctx.almacen.transaccion(async (tx) => {
    const filas = await Promise.all(
      cambios.map(async (c) => ({ c: await tx.leer("historialPrecios", c.id), p: await tx.leer("productos", c.productoId), k: await tx.leer("costos", c.productoId) })),
    );
    exigir(filas.length > 0 && filas.some((f) => f.c && !f.c.deshecho), "Ese aumento ya se deshizo.", "estado");
    const salteados: string[] = [];
    let vueltos = 0;
    for (const { c, p, k } of filas) {
      if (!c || c.deshecho || !p) continue;
      tx.actualizar("historialPrecios", c.id, { deshecho: true });
      if (p.precio !== c.despues) {
        salteados.push(p.nombre);
        continue;
      }
      tx.actualizar("productos", p.id, { precio: c.antes, precioActualizadoEl: ctx.ahora.toISOString() });
      if (k && c.costoAntes !== null && c.costoAntes !== c.costoDespues && k.costoUnidad === c.costoDespues)
        tx.actualizar("costos", p.id, { costoUnidad: c.costoAntes, costoBulto: k.unidadesPorBulto === 1 ? c.costoAntes : c.costoAntes * k.unidadesPorBulto });
      vueltos++;
    }
    return { vueltos, salteados };
  });
}

// --- venta por kilo ----------------------------------------------------------------------------

export const esquemaKilo = z.object({
  declara: z.literal(true, { error: "Marcá que tienen la autorización de SENASA" }),
  numero: requerido(60, "Cargá el número de la autorización").min(3, "Revisá el número"),
  fecha,
});
/** Único camino para encender la venta por kilo: sin declaración, número y fecha no hay forma. */
export async function encenderKilo(ctx: Ctx, e: z.output<typeof esquemaKilo>): Promise<void> {
  exigirDueno(ctx);
  const d = esquemaKilo.safeParse(e);
  exigir(d.success, "Para vender por kilo hace falta la autorización de SENASA, con su número y su fecha.", "sin_permiso_senasa");
  exigir(d.data.fecha <= fechaLocal(ctx.ahora), "La fecha de la autorización no puede ser futura.", "fecha");
  const f: Fraccionado = {
    id: "fraccionado",
    habilitado: true,
    autorizacion: { numero: d.data.numero, fecha: d.data.fecha, declaradoPor: `${ctx.actor.nombre} (${ctx.actor.uid})`, declaradoEl: ctx.ahora.toISOString() },
  };
  await ctx.almacen.guardar("configuracion", "fraccionado", f);
}
export async function apagarKilo(ctx: Ctx): Promise<void> {
  exigirDueno(ctx);
  // Se conserva la autorización cargada: queda el registro de quién la declaró.
  await ctx.almacen.guardar("configuracion", "fraccionado", { ...(await leerFraccionado(ctx.almacen)), habilitado: false });
}
