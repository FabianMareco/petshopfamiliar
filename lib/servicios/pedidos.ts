import type { Transaccion } from "@/lib/almacen/tipos";
import { fechasDeConsumo, subtotalDe } from "@/lib/dominio/calculos";
import { calcularEnvio } from "@/lib/dominio/envio";
import { estadoEfectivo, puedePasar } from "@/lib/dominio/estados";
import { aSlug, fechaLocal, pesos } from "@/lib/dominio/formato";
import { disponible } from "@/lib/dominio/stock";
import type {
  ArchivoGuardado,
  Canal,
  Cliente,
  Comprobante,
  EstadoPedido,
  ItemPedido,
  MedioId,
  MotivoRevision,
  Pedido,
  Producto,
  Reserva,
  TipoEntrega,
} from "@/lib/dominio/tipos";
import { telefonoWa } from "@/lib/dominio/whatsapp";
import { MEDIOS, type ResultadoDeCobro } from "@/lib/pagos";
import type { z } from "zod";
import { type Ctx, exigir, exigirDueno, leerFraccionado, leerSitio, nuevoId } from "./contexto";
import type { pedidoWeb } from "./esquemas";

type Linea = { productoId: string; cantidad: number; porKilo: boolean };
type Existencias = Map<string, { producto: Producto; reserva: Reserva | null }>;

/** Dos renglones del mismo producto se suman: si no, cada uno pasaría el control de stock por separado. */
export function unirLineas<T extends Linea>(lineas: T[]): T[] {
  const mapa = new Map<string, T>();
  for (const l of lineas) {
    const clave = `${l.productoId}|${l.porKilo}`;
    const previa = mapa.get(clave);
    mapa.set(clave, previa ? { ...previa, cantidad: previa.cantidad + l.cantidad } : { ...l });
  }
  return [...mapa.values()];
}

// --- stock dentro de una transacción -------------------------------------------------------

async function leerExistencias(tx: Transaccion, ids: string[]): Promise<Existencias> {
  const unicos = [...new Set(ids)];
  const pares = await Promise.all(
    unicos.map(async (id) => [id, await tx.leer("productos", id), await tx.leer("reservas", id)] as const),
  );
  return new Map(pares.flatMap(([id, producto, reserva]) => (producto ? [[id, { producto, reserva }]] : [])));
}
function idsConStock(items: ItemPedido[]): string[] {
  return items.filter((i) => !i.porKilo).map((i) => i.productoId);
}
function faltantes(items: ItemPedido[], ex: Existencias, ahora: Date, pedidoId?: string) {
  return items.filter((i) => {
    if (i.porKilo) return true;
    const e = ex.get(i.productoId);
    if (!e || e.producto.stock === null) return true;
    const reserva = e.reserva && pedidoId ? sinPedido(e.reserva, pedidoId) : e.reserva;
    return (disponible(e.producto, reserva, ahora) ?? 0) < i.cantidad;
  });
}
function sinPedido(r: Reserva, pedidoId: string): Reserva {
  return { ...r, porPedido: Object.fromEntries(Object.entries(r.porPedido).filter(([k]) => k !== pedidoId)) };
}
/** Lo que efectivamente hay para apartar. Lo que falta se consigue por pedido y no toca el stock. */
function apartable(items: ItemPedido[], ex: Existencias, ahora: Date, pedidoId: string): Record<string, number> {
  const r: Record<string, number> = {};
  for (const i of items) {
    const e = ex.get(i.productoId);
    if (i.porKilo || !e || e.producto.stock === null) continue;
    const libres = disponible(e.producto, e.reserva && sinPedido(e.reserva, pedidoId), ahora) ?? 0;
    const n = Math.min(libres, i.cantidad);
    if (n > 0) r[i.productoId] = n;
  }
  return r;
}
function escribirReserva(
  tx: Transaccion,
  ex: Existencias,
  pedidoId: string,
  cantidades: Record<string, number>,
  venceEl: string | null,
  ahora: Date,
) {
  for (const [productoId, cantidad] of Object.entries(cantidades)) {
    const previas = ex.get(productoId)?.reserva?.porPedido ?? {};
    const vigentes = Object.fromEntries(
      Object.entries(previas).filter(([, r]) => r.venceEl === null || Date.parse(r.venceEl) > ahora.getTime()),
    );
    tx.guardar("reservas", productoId, {
      id: productoId,
      porPedido: { ...vigentes, [pedidoId]: { cantidad, venceEl } },
    });
  }
}
function moverStock(
  tx: Transaccion,
  ex: Existencias,
  pedido: Pedido,
  hacer: ResultadoDeCobro["stock"] | "liberar",
  venceEl: string | null,
  ahora: Date,
): Pedido["stock"] {
  const actual = pedido.stock;
  if (hacer === "nada") return actual;
  if (hacer === "reservar") {
    const cantidades = apartable(pedido.items, ex, ahora, pedido.id);
    escribirReserva(tx, ex, pedido.id, cantidades, venceEl, ahora);
    return { estado: "reservado", cantidades };
  }
  const quitarReserva = () => {
    for (const productoId of Object.keys(actual.cantidades)) {
      const r = ex.get(productoId)?.reserva;
      if (r) tx.guardar("reservas", productoId, sinPedido(r, pedido.id));
    }
  };
  if (hacer === "descontar") {
    if (actual.estado === "descontado") return actual;
    const cantidades = actual.estado === "reservado" ? actual.cantidades : apartable(pedido.items, ex, ahora, pedido.id);
    for (const [productoId, n] of Object.entries(cantidades)) {
      const p = ex.get(productoId)?.producto;
      if (p && p.stock !== null) tx.actualizar("productos", productoId, { stock: Math.max(0, p.stock - n) });
    }
    if (actual.estado === "reservado") quitarReserva();
    return { estado: "descontado", cantidades };
  }
  // liberar
  if (actual.estado === "reservado") quitarReserva();
  if (actual.estado === "descontado") {
    for (const [productoId, n] of Object.entries(actual.cantidades)) {
      const p = ex.get(productoId)?.producto;
      if (p && p.stock !== null) tx.actualizar("productos", productoId, { stock: p.stock + n });
    }
  }
  return { estado: "libre", cantidades: {} };
}

// --- creación --------------------------------------------------------------------------------

async function siguienteNumero(tx: Transaccion) {
  const c = await tx.leer("contadores", "pedidos");
  const ultimo = (c?.ultimo ?? 0) + 1;
  return { ultimo, numero: `PSF-${String(ultimo).padStart(4, "0")}` };
}

async function valorarLineas(tx: Transaccion, lineas: Linea[]) {
  const fraccionado = await leerFraccionado(tx);
  const ex = await leerExistencias(tx, lineas.map((l) => l.productoId));
  const costos = new Map(
    await Promise.all([...ex.keys()].map(async (id) => [id, await tx.leer("costos", id)] as const)),
  );
  const items = lineas.map((l): ItemPedido => {
    const p = ex.get(l.productoId)?.producto;
    exigir(p?.publicado, "Uno de los productos ya no está disponible. Actualizá el carrito.", "producto");
    const costo = costos.get(p.id) ?? null;
    if (l.porKilo) {
      exigir(fraccionado.habilitado && fraccionado.autorizacion, "Vendemos solo envases cerrados.", "kilo_apagado");
      exigir(costo?.precioKilo, `${p.nombre} no se vende por kilo.`, "producto");
    }
    return {
      productoId: p.id,
      nombre: p.nombre,
      contenidoKg: p.contenidoKg,
      precio: l.porKilo ? (costo?.precioKilo ?? null) : p.precioModo === "mostrar" ? p.precio : null,
      cantidad: l.cantidad,
      porKilo: l.porKilo,
    };
  });
  const congelados = items.map((i) => {
    const c = costos.get(i.productoId) ?? null;
    if (!c) return { productoId: i.productoId, costoUnidad: null };
    return {
      productoId: i.productoId,
      costoUnidad: i.porKilo ? Math.round(c.costoUnidad / i.contenidoKg) : c.costoUnidad,
    };
  });
  return { ex, items, congelados };
}

/** El precio, el envío y el estado salen de acá, nunca de lo que mandó el navegador. */
export async function crearPedidoWeb(
  ctx: Ctx & { email: string | null },
  entrada: z.output<typeof pedidoWeb>,
): Promise<{ id: string; numero: string; repetido: boolean }> {
  const uid = ctx.actor.uid;
  const lineas = unirLineas(entrada.items);
  const claveIdem = `${uid}_${entrada.clave}`;

  return ctx.almacen.transaccion(async (tx) => {
    const previo = await tx.leer("idempotencia", claveIdem);
    if (previo) {
      const p = await tx.leer("pedidos", previo.pedidoId);
      if (p) return { id: p.id, numero: p.numero, repetido: true };
    }
    const sitio = await leerSitio(tx);
    const { tipo } = entrada.entrega;
    exigir(
      tipo === "envio" || (tipo === "retiro_local" ? sitio.retiro.local : sitio.retiro.feria),
      "Por ahora no ofrecemos retiro. Elegí envío.",
      "retiro",
    );
    const medio = MEDIOS[entrada.medio];
    exigir(medio.disponible(sitio), "Ese medio de pago no está disponible.", "medio");

    const { ex, items, congelados } = await valorarLineas(tx, lineas);
    const { ultimo, numero } = await siguienteNumero(tx);
    const cliente = await tx.leer("clientes", uid);

    const subtotal = subtotalDe(items);
    const envio = calcularEnvio(sitio.zonas, tipo, entrada.entrega.barrio);
    exigir(
      sitio.minimoCompra === null || subtotal === null || subtotal >= sitio.minimoCompra,
      `El mínimo de compra es ${pesos(sitio.minimoCompra ?? 0)}.`,
      "minimo",
    );
    const motivos: MotivoRevision[] = [];
    if (faltantes(items, ex, ctx.ahora).length) motivos.push("disponibilidad");
    if (items.some((i) => i.precio === null || (!i.porKilo && !ex.get(i.productoId)?.producto.precioRevisado)))
      motivos.push("precio");
    if (envio === null) motivos.push("envio");
    if (entrada.medio === "efectivo") motivos.push("efectivo");

    const ahora = ctx.ahora.toISOString();
    const pedido: Pedido = {
      id: nuevoId(),
      numero,
      token: nuevoId(),
      estado: "a_confirmar",
      canal: "web",
      clienteId: uid,
      contacto: { nombre: entrada.nombre, telefono: entrada.telefono, email: ctx.email },
      entrega: { ...entrada.entrega, fecha: null, orden: 0 },
      items,
      subtotal,
      envio,
      total: subtotal === null || envio === null ? null : subtotal + envio,
      motivosRevision: motivos,
      venceEl: null,
      pago: {
        medio: entrada.medio,
        estado: "pendiente",
        monto: null,
        aprobadoPor: null,
        aprobadoEl: null,
        motivoRechazo: null,
        cobradoEnEntrega: null,
      },
      stock: { estado: "libre", cantidades: {} },
      historial: [{ estado: "a_confirmar", fecha: ahora, por: "cliente", nota: null }],
      creadoEl: ahora,
      entregadoEl: null,
    };
    if (motivos.length === 0) aplicarInicio(tx, ex, pedido, medio.iniciar(pedido, sitio, ctx.ahora), "sistema", ctx.ahora);

    const direccion = {
      barrio: entrada.entrega.barrio,
      direccion: entrada.entrega.direccion,
      referencia: entrada.entrega.referencia,
    };
    const base: Cliente = cliente ?? clienteNuevo(uid, uid, ahora);
    const cambiaAviso = entrada.aceptaAvisos && !base.aceptaAvisos;
    tx.guardar("clientes", uid, {
      ...base,
      nombre: entrada.nombre,
      telefono: entrada.telefono,
      email: ctx.email,
      direcciones:
        tipo === "envio"
          ? [direccion, ...base.direcciones.filter((d) => aSlug(d.direccion) !== aSlug(direccion.direccion))].slice(0, 4)
          : base.direcciones,
      aceptaAvisos: base.aceptaAvisos || entrada.aceptaAvisos,
      aceptoAvisosEl: cambiaAviso ? ahora : base.aceptoAvisosEl,
    });
    tx.guardar("contadores", "pedidos", { ultimo });
    tx.guardar("idempotencia", claveIdem, { pedidoId: pedido.id });
    tx.guardar("pedidosCostos", pedido.id, { id: pedido.id, items: congelados });
    tx.guardar("pedidos", pedido.id, pedido);
    return { id: pedido.id, numero, repetido: false };
  });
}

export function idPorTelefono(telefono: string): string {
  return `tel-${telefonoWa(telefono)}`;
}

export function clienteNuevo(id: string, uid: string | null, ahora: string): Cliente {
  return {
    id,
    uid,
    nombre: "",
    email: null,
    telefono: "",
    direcciones: [],
    mascotas: [],
    aceptaAvisos: false,
    aceptoAvisosEl: null,
    tokenBaja: nuevoId(),
    consumos: [],
    notas: "",
    creadoEl: ahora,
  };
}

function aplicarInicio(
  tx: Transaccion,
  ex: Existencias,
  pedido: Pedido,
  r: ResultadoDeCobro,
  por: string,
  ahora: Date,
) {
  pedido.stock = moverStock(tx, ex, pedido, r.stock, r.venceEl, ahora);
  pedido.estado = r.estado;
  pedido.venceEl = r.venceEl;
  pedido.pago = { ...pedido.pago, ...r.pago, motivoRechazo: null };
  pedido.motivosRevision = [];
  pedido.historial = [...pedido.historial, { estado: r.estado, fecha: ahora.toISOString(), por, nota: null }];
}

export interface PedidoManual {
  clave: string;
  canal: Exclude<Canal, "web">;
  clienteId: string | null;
  nombre: string;
  telefono: string;
  items: (Linea & { precio: number | null })[];
  entrega: { tipo: TipoEntrega; barrio: string; direccion: string; referencia: string; fecha: string | null };
  envio: number | null;
  medio: MedioId;
  /** Se llevó la mercadería y pagó en el momento, como en la feria. */
  entregadoYa: boolean;
}

/** Lo que llega por teléfono, por WhatsApp o en la feria. */
export async function crearPedidoManual(ctx: Ctx, e: PedidoManual): Promise<{ id: string; numero: string }> {
  exigirDueno(ctx);
  const ahora = ctx.ahora.toISOString();
  // El teléfono es la identidad de quien no entra con Google: así no hace falta recorrer todos los clientes.
  const clienteId = e.clienteId ?? (e.telefono ? idPorTelefono(e.telefono) : nuevoId());

  return ctx.almacen.transaccion(async (tx) => {
    const claveIdem = `${ctx.actor.uid}_${e.clave}`;
    const previo = await tx.leer("idempotencia", claveIdem);
    if (previo) {
      const p = await tx.leer("pedidos", previo.pedidoId);
      if (p) return { id: p.id, numero: p.numero };
    }
    const sitio = await leerSitio(tx);
    const lineas = unirLineas(e.items);
    const { ex, items, congelados } = await valorarLineas(tx, lineas);
    // La familia sí puede acordar un precio distinto en el momento.
    items.forEach((i, n) => (i.precio = lineas[n].precio ?? i.precio));
    const { ultimo, numero } = await siguienteNumero(tx);
    const cliente = await tx.leer("clientes", clienteId);
    const envio = e.entrega.tipo === "envio" ? e.envio : 0;
    const subtotal = subtotalDe(items);
    const total = subtotal === null || envio === null ? null : subtotal + envio;
    exigir(!e.entregadoYa || total !== null, "Falta un precio para cerrar la venta.", "precio");

    const pedido: Pedido = {
      id: nuevoId(),
      numero,
      token: nuevoId(),
      estado: "a_confirmar",
      canal: e.canal,
      clienteId,
      contacto: { nombre: e.nombre, telefono: e.telefono, email: cliente?.email ?? null },
      entrega: { ...e.entrega, franja: "", orden: 0 },
      items,
      subtotal,
      envio,
      total,
      motivosRevision: [...(subtotal === null ? (["precio"] as const) : []), ...(envio === null ? (["envio"] as const) : [])],
      venceEl: null,
      pago: {
        medio: e.medio,
        estado: "pendiente",
        monto: null,
        aprobadoPor: null,
        aprobadoEl: null,
        motivoRechazo: null,
        cobradoEnEntrega: null,
      },
      stock: { estado: "libre", cantidades: {} },
      historial: [{ estado: "a_confirmar", fecha: ahora, por: ctx.actor.nombre, nota: "Cargado a mano" }],
      creadoEl: ahora,
      entregadoEl: null,
    };
    const base = cliente ?? clienteNuevo(clienteId, null, ahora);
    const direccion = { barrio: e.entrega.barrio, direccion: e.entrega.direccion, referencia: e.entrega.referencia };
    let consumos = base.consumos;
    if (e.entregadoYa && total !== null) {
      pedido.stock = moverStock(tx, ex, pedido, "descontar", null, ctx.ahora);
      pedido.estado = "entregado";
      pedido.entregadoEl = ahora;
      pedido.pago = {
        ...pedido.pago,
        estado: "aprobado",
        monto: total,
        aprobadoPor: ctx.actor.nombre,
        aprobadoEl: ahora,
        cobradoEnEntrega: { medio: e.medio, monto: total },
      };
      pedido.historial.push({ estado: "entregado", fecha: ahora, por: ctx.actor.nombre, nota: "Entregado en el momento" });
      consumos = renovarConsumos(base, pedido, fechaLocal(ctx.ahora));
    } else if (total !== null) {
      aplicarInicio(tx, ex, pedido, MEDIOS[e.medio].iniciar(pedido, sitio, ctx.ahora), ctx.actor.nombre, ctx.ahora);
    }
    tx.guardar("clientes", clienteId, {
      ...base,
      nombre: e.nombre || base.nombre,
      telefono: e.telefono || base.telefono,
      direcciones:
        direccion.direccion && !base.direcciones.some((d) => aSlug(d.direccion) === aSlug(direccion.direccion))
          ? [direccion, ...base.direcciones].slice(0, 4)
          : base.direcciones,
      consumos,
    });
    tx.guardar("contadores", "pedidos", { ultimo });
    tx.guardar("idempotencia", claveIdem, { pedidoId: pedido.id });
    tx.guardar("pedidosCostos", pedido.id, { id: pedido.id, items: congelados });
    tx.guardar("pedidos", pedido.id, pedido);
    return { id: pedido.id, numero };
  });
}

// --- cambios de estado -------------------------------------------------------------------------

async function abrir(tx: Transaccion, pedidoId: string, ahora: Date) {
  const pedido = await tx.leer("pedidos", pedidoId);
  exigir(pedido, "No encontramos ese pedido.", "no_existe");
  return { pedido, estado: estadoEfectivo(pedido, ahora) };
}
function exigirPaso(desde: EstadoPedido, hacia: EstadoPedido) {
  exigir(puedePasar(desde, hacia), "El pedido cambió mientras lo mirabas. Actualizá la pantalla.", "estado");
}
function paso(pedido: Pedido, estado: EstadoPedido, ctx: Ctx, nota: string | null = null) {
  return [...pedido.historial, { estado, fecha: ctx.ahora.toISOString(), por: ctx.actor.nombre, nota }];
}

/** Cierra el total y le pide el pago al cliente. También reabre uno vencido. */
export async function confirmarPedido(
  ctx: Ctx,
  e: { id: string; envio: number | null; precios: (number | null)[]; seguirSinStock: boolean },
): Promise<Pedido> {
  exigirDueno(ctx);
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigir(estado === "a_confirmar" || estado === "vencido", "Este pedido ya estaba confirmado.", "estado");
    const sitio = await leerSitio(tx);
    const items = pedido.items.map((i, n) => ({ ...i, precio: e.precios[n] ?? i.precio }));
    const envio = pedido.entrega.tipo === "envio" ? (e.envio ?? pedido.envio) : 0;
    const subtotal = subtotalDe(items);
    exigir(subtotal !== null, "Falta el precio de un producto.", "precio");
    exigir(envio !== null, "Falta el precio del envío. Si es sin cargo, poné 0.", "envio");

    const ex = await leerExistencias(tx, idsConStock(items));
    const sinStock = faltantes(items, ex, ctx.ahora, pedido.id).filter((i) => {
      const p = ex.get(i.productoId)?.producto;
      return p && p.stock !== null && !i.porKilo;
    });
    exigir(
      e.seguirSinStock || sinStock.length === 0,
      `No alcanza el stock de ${sinStock.map((i) => i.nombre).join(", ")}.`,
      "sin_stock",
    );
    const nuevo: Pedido = { ...pedido, items, envio, subtotal, total: subtotal + envio };
    aplicarInicio(tx, ex, nuevo, MEDIOS[pedido.pago.medio].iniciar(nuevo, sitio, ctx.ahora), ctx.actor.nombre, ctx.ahora);
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function adjuntarComprobante(
  ctx: Ctx,
  e: { pedidoId: string; archivo: ArchivoGuardado; huella: string },
): Promise<void> {
  const comprobanteId = nuevoId();
  await ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.pedidoId, ctx.ahora);
    exigir(ctx.actor.rol === "dueno" || pedido.clienteId === ctx.actor.uid, "No encontramos ese pedido.", "no_existe");
    exigir(
      estado !== "vencido",
      "Pasó el plazo para transferir. Si ya transferiste, escribinos por WhatsApp y lo reabrimos.",
      "vencido",
    );
    exigirPaso(estado, "comprobante_enviado");
    const ex = await leerExistencias(tx, Object.keys(pedido.stock.cantidades));
    // Con el comprobante en mano, la reserva deja de vencer.
    escribirReserva(tx, ex, pedido.id, pedido.stock.cantidades, null, ctx.ahora);
    const c: Comprobante = {
      id: comprobanteId,
      pedidoId: pedido.id,
      numero: pedido.numero,
      clienteId: pedido.clienteId,
      archivo: e.archivo,
      huella: e.huella,
      subidoEl: ctx.ahora.toISOString(),
    };
    tx.guardar("comprobantes", c.id, c);
    tx.actualizar("pedidos", pedido.id, {
      estado: "comprobante_enviado",
      venceEl: null,
      pago: { ...pedido.pago, estado: "en_revision", motivoRechazo: null },
      historial: paso(pedido, "comprobante_enviado", ctx),
    });
  });
}

/** Único camino a `pagado`. */
export async function aprobarPago(ctx: Ctx, e: { id: string; sinComprobante: boolean }): Promise<Pedido> {
  exigirDueno(ctx);
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigir(pedido.pago.medio === "transferencia", "Este pedido se cobra al entregar.", "medio");
    // Un pedido cargado a mano recibe el comprobante por WhatsApp: ahí alcanza con la confirmación expresa.
    const directo = estado === "esperando_pago" && pedido.canal !== "web" && e.sinComprobante;
    exigir(estado === "comprobante_enviado" || directo, "Todavía no hay un comprobante para aprobar.", "estado");
    const ex = await leerExistencias(tx, Object.keys(pedido.stock.cantidades));
    const r = MEDIOS.transferencia.confirmar(pedido, ctx.actor.nombre, ctx.ahora);
    const nuevo: Pedido = {
      ...pedido,
      stock: moverStock(tx, ex, pedido, r.stock, null, ctx.ahora),
      estado: r.estado,
      venceEl: null,
      pago: { ...pedido.pago, ...r.pago },
      historial: paso(pedido, r.estado, ctx, directo ? "Aprobado sin archivo" : null),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function rechazarPago(ctx: Ctx, e: { id: string; motivo: string }): Promise<Pedido> {
  exigirDueno(ctx);
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigir(estado === "comprobante_enviado", "Este comprobante ya se revisó.", "estado");
    const sitio = await leerSitio(tx);
    const ex = await leerExistencias(tx, Object.keys(pedido.stock.cantidades));
    const { venceEl } = MEDIOS.transferencia.iniciar(pedido, sitio, ctx.ahora);
    escribirReserva(tx, ex, pedido.id, pedido.stock.cantidades, venceEl, ctx.ahora);
    const nuevo: Pedido = {
      ...pedido,
      estado: "esperando_pago",
      venceEl,
      pago: { ...pedido.pago, estado: "pendiente", motivoRechazo: e.motivo },
      historial: paso(pedido, "esperando_pago", ctx, `Comprobante rechazado: ${e.motivo}`),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function avanzarPedido(ctx: Ctx, e: { id: string; a: "preparando" | "en_reparto" }): Promise<Pedido> {
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigirAlcance(ctx, pedido);
    if (e.a === "preparando") {
      exigirDueno(ctx);
      // De «para confirmar» a «preparando» se llega solo por confirmarPedido, que cierra el total.
      exigir(estado === "pagado", "Primero hay que aprobar el pago.", "estado");
    }
    exigirPaso(estado, e.a);
    const nuevo: Pedido = {
      ...pedido,
      estado: e.a,
      entrega: {
        ...pedido.entrega,
        fecha: e.a === "en_reparto" ? (pedido.entrega.fecha ?? fechaLocal(ctx.ahora)) : pedido.entrega.fecha,
      },
      historial: paso(pedido, e.a, ctx),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

/** El rol reparto solo toca lo que tiene asignado para hoy (o quedó de antes). */
function exigirAlcance(ctx: Ctx, p: Pedido) {
  if (ctx.actor.rol === "dueno") return;
  exigir(
    ctx.actor.rol === "reparto" && p.entrega.fecha !== null && p.entrega.fecha <= fechaLocal(ctx.ahora),
    "Ese pedido no está en el reparto de hoy.",
    "sin_permiso",
  );
}

function renovarConsumos(cliente: Cliente, pedido: Pedido, hoy: string): Cliente["consumos"] {
  return cliente.consumos.map((c) => {
    const item = pedido.items.find((i) => i.productoId === c.productoId && !i.porKilo);
    if (!item) return c;
    const kilos = item.contenidoKg * item.cantidad;
    // Si todavía le quedaba comida, la bolsa nueva se suma a lo que había.
    const desde = c.terminaEl > hoy ? c.terminaEl : hoy;
    const { terminaEl } = fechasDeConsumo(desde, kilos, c.gramosPorDia);
    return { ...c, contenidoKg: kilos, ultimaCompra: hoy, terminaEl, avisadoEl: null };
  });
}

export async function entregarPedido(
  ctx: Ctx,
  e: { id: string; cobro: { medio: MedioId; monto: number } | null },
): Promise<Pedido> {
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigirAlcance(ctx, pedido);
    exigirPaso(estado, "entregado");
    const yaPago = pedido.pago.estado === "aprobado";
    exigir(yaPago || e.cobro, "Anotá cuánto se cobró y cómo.", "cobro");
    const cliente = await tx.leer("clientes", pedido.clienteId);
    const ahora = ctx.ahora.toISOString();
    const nuevo: Pedido = {
      ...pedido,
      estado: "entregado",
      entregadoEl: ahora,
      pago: yaPago
        ? pedido.pago
        : {
            ...pedido.pago,
            estado: "aprobado",
            monto: e.cobro!.monto,
            aprobadoPor: ctx.actor.nombre,
            aprobadoEl: ahora,
            cobradoEnEntrega: e.cobro,
          },
      historial: paso(pedido, "entregado", ctx),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    if (cliente) tx.actualizar("clientes", cliente.id, { consumos: renovarConsumos(cliente, pedido, fechaLocal(ctx.ahora)) });
    return nuevo;
  });
}

export async function noEntregado(ctx: Ctx, e: { id: string; motivo: string }): Promise<Pedido> {
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    exigirAlcance(ctx, pedido);
    exigirPaso(estado, "no_entregado");
    const nuevo: Pedido = { ...pedido, estado: "no_entregado", historial: paso(pedido, "no_entregado", ctx, e.motivo) };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function cancelarPedido(ctx: Ctx, e: { id: string; motivo: string }): Promise<Pedido> {
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido, estado } = await abrir(tx, e.id, ctx.ahora);
    if (ctx.actor.rol === "cliente") {
      exigir(pedido.clienteId === ctx.actor.uid, "No encontramos ese pedido.", "no_existe");
      exigir(
        estado === "a_confirmar" || estado === "esperando_pago",
        "Este pedido ya está en marcha. Escribinos por WhatsApp para cancelarlo.",
        "estado",
      );
    } else exigirDueno(ctx);
    exigirPaso(estado, "cancelado");
    const ex = await leerExistencias(tx, Object.keys(pedido.stock.cantidades));
    const nuevo: Pedido = {
      ...pedido,
      stock: moverStock(tx, ex, pedido, "liberar", null, ctx.ahora),
      estado: "cancelado",
      venceEl: null,
      pago: { ...pedido.pago, estado: MEDIOS[pedido.pago.medio].reintegrar(pedido) },
      historial: paso(pedido, "cancelado", ctx, e.motivo || null),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function marcarReintegro(ctx: Ctx, e: { id: string }): Promise<Pedido> {
  exigirDueno(ctx);
  return ctx.almacen.transaccion(async (tx) => {
    const { pedido } = await abrir(tx, e.id, ctx.ahora);
    exigir(pedido.pago.estado === "reintegro_pendiente", "Este pedido no tiene una devolución pendiente.", "estado");
    const nuevo: Pedido = {
      ...pedido,
      pago: { ...pedido.pago, estado: "reintegrado" },
      historial: paso(pedido, pedido.estado, ctx, "Se devolvió la plata"),
    };
    tx.guardar("pedidos", pedido.id, nuevo);
    return nuevo;
  });
}

export async function programarEntrega(ctx: Ctx, e: { id: string; fecha: string | null; orden: number }): Promise<void> {
  exigirDueno(ctx);
  await ctx.almacen.transaccion(async (tx) => {
    const { pedido } = await abrir(tx, e.id, ctx.ahora);
    tx.actualizar("pedidos", pedido.id, { entrega: { ...pedido.entrega, fecha: e.fecha, orden: e.orden } });
  });
}
