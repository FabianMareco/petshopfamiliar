import { ganancia } from "@/lib/dominio/calculos";
import { estadoEfectivo } from "@/lib/dominio/estados";
import { agendaDeFerias, proximaFeria } from "@/lib/dominio/ferias";
import { fechaLocal, fechaLarga, lunesDe, pesos, sumarDias } from "@/lib/dominio/formato";
import { calcularPendientes } from "@/lib/dominio/pendientes";
import { disponible } from "@/lib/dominio/stock";
import type { Costo, EstadoPedido, Pedido, Producto, Reserva, Rol, Sitio } from "@/lib/dominio/tipos";
import { completarTexto } from "@/lib/dominio/whatsapp";
import { ErrorDeNegocio, exigir, leerFraccionado, leerSitio } from "@/lib/servicios/contexto";
import { bajoMinimo, paraAvisar } from "@/lib/servicios/gestion";
import { entregadosEnSemana, resumir, vuelvenEn60 } from "@/lib/servicios/numeros";
import { URL_SITIO } from "@/lib/url";
import type { CtxPanel } from "./acciones";

const ABIERTOS: EstadoPedido[] = ["a_confirmar", "esperando_pago", "comprobante_enviado", "pagado", "preparando", "en_reparto", "no_entregado"];

export interface FilaPedido {
  id: string;
  numero: string;
  estado: EstadoPedido;
  canal: Pedido["canal"];
  nombre: string;
  telefono: string;
  barrio: string;
  tipo: Pedido["entrega"]["tipo"];
  fechaEntrega: string | null;
  detalle: string;
  total: number | null;
  medio: Pedido["pago"]["medio"];
  motivos: Pedido["motivosRevision"];
  devolver: boolean;
  venceEl: string | null;
  creadoEl: string;
}
function fila(p: Pedido, ahora: Date): FilaPedido {
  return {
    id: p.id, numero: p.numero, estado: estadoEfectivo(p, ahora), canal: p.canal,
    nombre: p.contacto.nombre, telefono: p.contacto.telefono, barrio: p.entrega.barrio, tipo: p.entrega.tipo, fechaEntrega: p.entrega.fecha,
    detalle: p.items.map((i) => (i.porKilo ? `${i.cantidad} kg de ${i.nombre}` : `${i.cantidad} × ${i.nombre} ${String(i.contenidoKg).replace(".", ",")} kg`)).join(", "),
    total: p.total, medio: p.pago.medio, motivos: p.motivosRevision, devolver: p.pago.estado === "reintegro_pendiente", venceEl: p.venceEl, creadoEl: p.creadoEl,
  };
}
export interface ProductoPanel extends Producto {
  costo: Costo | null;
  libres: number | null;
  gana: { pesos: number; fraccion: number } | null;
}
async function productosPanel(ctx: CtxPanel): Promise<ProductoPanel[]> {
  const [productos, costos, reservas] = await Promise.all([ctx.almacen.listar("productos"), ctx.almacen.listar("costos"), ctx.almacen.listar("reservas")]);
  const c = new Map(costos.map((x) => [x.productoId, x]));
  const r = new Map(reservas.map((x) => [x.id, x]));
  return productos
    .map((p) => ({ ...p, costo: c.get(p.id) ?? null, libres: disponible(p, r.get(p.id) ?? null, ctx.ahora), gana: ganancia(p.precio, c.get(p.id)?.costoUnidad ?? null) }))
    .sort((a, b) => (a.marca ?? a.nombre).localeCompare(b.marca ?? b.nombre, "es") || a.nombre.localeCompare(b.nombre, "es") || a.contenidoKg - b.contenidoKg);
}

/** Mensajes listos para WhatsApp según el momento del pedido. */
export function mensajeDePedido(sitio: Sitio, p: Pedido, estado: EstadoPedido): string | null {
  const { alias, titular } = sitio.mediosPago.transferencia;
  const datos = {
    nombre: p.contacto.nombre.split(" ")[0],
    numero: p.numero,
    total: p.total === null ? "a confirmar" : pesos(p.total),
    motivo: (p.pago.motivoRechazo ?? "").replace(/\.$/, ""),
    transferencia: alias && titular ? `Para transferir: alias ${alias}, a nombre de ${titular}. Mandanos el comprobante por acá.` : "Te pasamos por acá los datos para transferir.",
    enlace: p.canal === "web" ? `${URL_SITIO}/mis-pedidos/${p.id}` : `${URL_SITIO}/seguimiento/${p.token}`,
  };
  if (estado === "esperando_pago") return completarTexto(sitio, p.canal !== "web" ? "confirmadoManual" : p.pago.motivoRechazo ? "rechazado" : "confirmado", datos);
  if (estado === "pagado" || estado === "en_reparto" || estado === "entregado") return completarTexto(sitio, estado, datos);
  return null;
}

export interface EntregaReparto {
  id: string;
  numero: string;
  estado: EstadoPedido;
  nombre: string;
  telefono: string;
  barrio: string;
  direccion: string;
  referencia: string;
  franja: string;
  items: { nombre: string; contenidoKg: number; cantidad: number; porKilo: boolean }[];
  /** null = ya está pago. */
  aCobrar: number | null;
  cobrado: { medio: "transferencia" | "efectivo"; monto: number } | null;
  orden: number;
  mensaje: string | null;
}
/** Lo único que recibe el rol reparto. Se arma campo a campo: ni costos, ni historial, ni correo. */
function entrega(p: Pedido, sitio: Sitio, ahora: Date): EntregaReparto {
  const estado = estadoEfectivo(p, ahora);
  return {
    id: p.id, numero: p.numero, estado, nombre: p.contacto.nombre, telefono: p.contacto.telefono,
    barrio: p.entrega.barrio, direccion: p.entrega.direccion, referencia: p.entrega.referencia, franja: p.entrega.franja,
    items: p.items.map((i) => ({ nombre: i.nombre, contenidoKg: i.contenidoKg, cantidad: i.cantidad, porKilo: i.porKilo })),
    aCobrar: p.pago.estado === "aprobado" ? null : p.total, cobrado: p.pago.cobradoEnEntrega, orden: p.entrega.orden, mensaje: mensajeDePedido(sitio, p, estado),
  };
}

async function abiertos(ctx: CtxPanel) {
  return ctx.almacen.listar("pedidos", { donde: [["estado", "in", ABIERTOS]] });
}
type Params = Record<string, string | undefined>;
interface Vista<S> {
  roles: Rol[];
  cargar: (ctx: CtxPanel, p: Params) => Promise<S>;
}
const vista = <S>(roles: Rol[], cargar: Vista<S>["cargar"]): Vista<S> => ({ roles, cargar });
const D: Rol[] = ["dueno"];

export const VISTAS = {
  hoy: vista(D, async (ctx) => {
    const a = ctx.almacen;
    const hoy = fechaLocal(ctx.ahora);
    const [pedidos, devoluciones, productos, reservas, clientes, ferias, sitio, fraccionado, usuarios, arrepentimientos, encargos, recientes] = await Promise.all([
      abiertos(ctx),
      a.listar("pedidos", { donde: [["pago.estado", "==", "reintegro_pendiente"]] }),
      a.listar("productos"),
      a.listar("reservas"),
      a.listar("clientes", { donde: [["aceptaAvisos", "==", true]] }),
      a.listar("ferias"),
      leerSitio(a),
      leerFraccionado(a),
      ctx.usuarios.listar().catch(() => null),
      a.listar("arrepentimientos", { donde: [["estado", "==", "reintegro_pendiente"]] }),
      a.listar("encargos", { donde: [["estado", "in", ["pendiente", "llego"]]] }),
      a.listar("pedidos", { donde: [["entregadoEl", ">=", new Date(ctx.ahora.getTime() - 15 * 86_400_000).toISOString()]] }),
    ]);
    const filas = pedidos.map((p) => fila(p, ctx.ahora)).sort((x, y) => x.creadoEl.localeCompare(y.creadoEl));
    const proxima = proximaFeria(ferias, hoy);
    return {
      hoy,
      confirmar: filas.filter((f) => f.estado === "a_confirmar"),
      comprobantes: filas.filter((f) => f.estado === "comprobante_enviado"),
      preparar: filas.filter((f) => f.estado === "pagado"),
      entregas: filas.filter((f) => f.tipo === "envio" && f.fechaEntrega !== null && f.fechaEntrega <= hoy && ["pagado", "preparando", "en_reparto", "no_entregado"].includes(f.estado)),
      sinDia: filas.filter((f) => f.fechaEntrega === null && f.tipo === "envio" && ["pagado", "preparando"].includes(f.estado)).length,
      devoluciones: devoluciones.map((p) => fila(p, ctx.ahora)),
      arrepentimientos,
      avisar: paraAvisar(clientes, hoy).length,
      pocoStock: bajoMinimo(productos, reservas, ctx.ahora).map((b) => ({ id: b.producto.id, nombre: b.producto.nombre, contenidoKg: b.producto.contenidoKg, libres: b.libres })),
      encargosPendientes: encargos.filter((e) => e.estado === "pendiente").length,
      encargosLlegados: encargos.filter((e) => e.estado === "llego"),
      feria: proxima && { lugar: proxima.feria.lugar, fecha: proxima.fecha, desde: proxima.feria.desde, hasta: proxima.feria.hasta },
      semana: { esta: entregadosEnSemana(recientes, hoy), anterior: entregadosEnSemana(recientes, hoy, 1) },
      pendientes: calcularPendientes({ sitio, fraccionado, productos, hayFeriaConDireccion: ferias.some((f) => f.direccion), usuarios: usuarios?.length ?? null }),
      kilo: { habilitado: fraccionado.habilitado, oculto: Boolean(sitio.avisoKiloOcultoHasta && Date.parse(sitio.avisoKiloOcultoHasta) > ctx.ahora.getTime()) },
    };
  }),

  pedidos: vista(D, async (ctx) => {
    const [vivos, ultimos] = await Promise.all([abiertos(ctx), ctx.almacen.listar("pedidos", { orden: ["creadoEl", "desc"], limite: 60 })]);
    const todos = new Map([...ultimos, ...vivos].map((p) => [p.id, p]));
    return { hoy: fechaLocal(ctx.ahora), pedidos: [...todos.values()].map((p) => fila(p, ctx.ahora)).sort((a, b) => b.creadoEl.localeCompare(a.creadoEl)) };
  }),

  pedido: vista(D, async (ctx, { id = "" }) => {
    const [p, costos, comprobantes, sitio] = await Promise.all([
      ctx.almacen.leer("pedidos", id),
      ctx.almacen.leer("pedidosCostos", id),
      ctx.almacen.listar("comprobantes", { donde: [["pedidoId", "==", id]] }),
      leerSitio(ctx.almacen),
    ]);
    exigir(p, "No encontramos ese pedido.", "no_existe");
    const estado = estadoEfectivo(p, ctx.ahora);
    comprobantes.sort((a, b) => b.subidoEl.localeCompare(a.subidoEl));
    const iguales = await Promise.all(comprobantes.map((c) => ctx.almacen.listar("comprobantes", { donde: [["huella", "==", c.huella]], limite: 10 })));
    const costo = costos?.items.every((i) => i.costoUnidad !== null) ? costos.items.reduce((s, i, n) => s + i.costoUnidad! * (p.items[n]?.cantidad ?? 0), 0) : null;
    return {
      hoy: fechaLocal(ctx.ahora),
      pedido: { ...p, estado },
      gana: p.total !== null && costo !== null ? p.total - costo : null,
      comprobantes: comprobantes.map((c, i) => ({
        id: c.id, tipo: c.archivo.tipo, subidoEl: c.subidoEl,
        repetidoEn: [...new Set(iguales[i].filter((x) => x.pedidoId !== id).map((x) => x.numero))],
      })),
      mensaje: mensajeDePedido(sitio, p, estado),
      seguimiento: `${URL_SITIO}/seguimiento/${p.token}`,
    };
  }),

  nuevoPedido: vista(D, async (ctx) => {
    const [productos, clientes, sitio] = await Promise.all([productosPanel(ctx), ctx.almacen.listar("clientes", { orden: ["creadoEl", "desc"], limite: 500 }), leerSitio(ctx.almacen)]);
    return {
      hoy: fechaLocal(ctx.ahora),
      productos: productos.map((p) => ({ id: p.id, nombre: p.nombre, marca: p.marca, categoria: p.categoria, especie: p.especie, etapa: p.etapa, contenidoKg: p.contenidoKg, precio: p.precio, precioKilo: p.costo?.precioKilo ?? null, libres: p.libres })),
      clientes: clientes.map((c) => ({ id: c.id, nombre: c.nombre, telefono: c.telefono, direccion: c.direcciones[0] ?? null })),
      zonas: sitio.zonas,
    };
  }),

  reparto: vista(["dueno", "reparto"], async (ctx, { dia }) => {
    const hoy = fechaLocal(ctx.ahora);
    // El rol reparto no elige el día: ve el de hoy.
    const fecha = ctx.actor.rol === "dueno" && dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : hoy;
    const [delDia, enCalle, sitio] = await Promise.all([
      ctx.almacen.listar("pedidos", { donde: [["entrega.fecha", "==", fecha]] }),
      fecha === hoy ? ctx.almacen.listar("pedidos", { donde: [["estado", "in", ["preparando", "en_reparto", "no_entregado", "pagado"]]] }) : Promise.resolve([]),
      leerSitio(ctx.almacen),
    ]);
    const deAntes = enCalle.filter((p) => p.entrega.fecha !== null && p.entrega.fecha < hoy);
    const visibles = [...delDia, ...deAntes].filter((p) => p.entrega.tipo === "envio" && ["pagado", "preparando", "en_reparto", "no_entregado", "entregado"].includes(p.estado));
    const orden = new Map(sitio.zonas.map((z, i) => [z.barrio, i]));
    const entregas = visibles.map((p) => entrega(p, sitio, ctx.ahora)).sort((a, b) => a.orden - b.orden || (orden.get(a.barrio) ?? 99) - (orden.get(b.barrio) ?? 99) || a.barrio.localeCompare(b.barrio, "es"));
    const sinDia = ctx.actor.rol === "dueno" ? enCalle.filter((p) => p.entrega.tipo === "envio" && !p.entrega.fecha && p.estado !== "en_reparto").map((p) => ({ id: p.id, numero: p.numero, nombre: p.contacto.nombre, barrio: p.entrega.barrio })) : [];
    return { hoy, fecha, entregas, sinDia };
  }),

  productos: vista(D, async (ctx) => {
    const [productos, sitio, fraccionado] = await Promise.all([productosPanel(ctx), leerSitio(ctx.almacen), leerFraccionado(ctx.almacen)]);
    return { productos, minima: sitio.gananciaMinima, kilo: fraccionado };
  }),
  producto: vista(D, async (ctx, { id = "" }) => {
    const [producto, costo, historial, fraccionado] = await Promise.all([
      ctx.almacen.leer("productos", id),
      ctx.almacen.leer("costos", id),
      ctx.almacen.listar("historialPrecios", { donde: [["productoId", "==", id]] }),
      leerFraccionado(ctx.almacen),
    ]);
    exigir(producto || !id, "Ese producto ya no existe.", "no_existe");
    return { producto, costo, kiloHabilitado: fraccionado.habilitado, historial: historial.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 20) };
  }),
  aumento: vista(D, async (ctx) => {
    const [productos, sitio] = await Promise.all([productosPanel(ctx), leerSitio(ctx.almacen)]);
    return { productos: productos.filter((p) => p.marca && p.precio !== null), redondeo: sitio.redondeo };
  }),
  historial: vista(D, async (ctx) => ({ cambios: await ctx.almacen.listar("historialPrecios", { orden: ["fecha", "desc"], limite: 200 }) })),
  lista: vista(D, async (ctx) => {
    const [productos, sitio] = await Promise.all([ctx.almacen.listar("productos"), leerSitio(ctx.almacen)]);
    // Sin costos a propósito: de acá sale lo que se manda a los clientes.
    return {
      hoy: fechaLocal(ctx.ahora),
      whatsapp: sitio.whatsapp,
      productos: productos.filter((p) => p.publicado).map((p) => ({ id: p.id, nombre: p.nombre, marca: p.marca, categoria: p.categoria, contenidoKg: p.contenidoKg, precio: p.precio })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || a.contenidoKg - b.contenidoKg),
    };
  }),

  compras: vista(D, async (ctx) => {
    const [productos, reservas, encargos, compras] = await Promise.all([
      ctx.almacen.listar("productos"), ctx.almacen.listar("reservas"),
      ctx.almacen.listar("encargos", { orden: ["creadoEl", "desc"], limite: 100 }), ctx.almacen.listar("compras", { orden: ["creadaEl", "desc"], limite: 30 }),
    ]);
    const pedidas = new Set(compras.filter((c) => c.estado === "pedida").flatMap((c) => c.items.map((i) => i.productoId)));
    return {
      faltan: bajoMinimo(productos, reservas as Reserva[], ctx.ahora).filter((b) => !pedidas.has(b.producto.id)).map((b) => ({ id: b.producto.id, nombre: b.producto.nombre, contenidoKg: b.producto.contenidoKg, libres: b.libres, sugerido: b.sugerido })),
      productos: productos.map((p) => ({ id: p.id, nombre: p.nombre, contenidoKg: p.contenidoKg })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
      hayMinimos: productos.some((p) => p.stockMinimo !== null),
      encargos, compras,
    };
  }),
  clientes: vista(D, async (ctx) => {
    const [clientes, sitio] = await Promise.all([ctx.almacen.listar("clientes", { orden: ["creadoEl", "desc"], limite: 500 }), leerSitio(ctx.almacen)]);
    return {
      avisar: paraAvisar(clientes, fechaLocal(ctx.ahora)).map((a) => ({
        clienteId: a.cliente.id, nombre: a.cliente.nombre, telefono: a.cliente.telefono, descripcion: a.consumo.descripcion, contenidoKg: a.consumo.contenidoKg, terminaEl: a.consumo.terminaEl, diasQueQuedan: a.diasQueQuedan,
        mensaje: completarTexto(sitio, "recompra", { nombre: a.cliente.nombre.split(" ")[0], producto: a.consumo.descripcion, baja: `${URL_SITIO}/baja/${a.cliente.tokenBaja}` }),
      })),
      clientes: clientes.map((c) => ({ id: c.id, nombre: c.nombre, telefono: c.telefono, barrio: c.direcciones[0]?.barrio ?? "", mascotas: c.mascotas.map((m) => m.nombre).join(", ") })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    };
  }),
  cliente: vista(D, async (ctx, { id = "" }) => {
    const [cliente, pedidos, productos] = await Promise.all([
      id ? ctx.almacen.leer("clientes", id) : null,
      id ? ctx.almacen.listar("pedidos", { donde: [["clienteId", "==", id]] }) : [],
      ctx.almacen.listar("productos"),
    ]);
    exigir(cliente || !id, "Ese cliente ya no existe.", "no_existe");
    return {
      hoy: fechaLocal(ctx.ahora),
      cliente,
      pedidos: pedidos.map((p) => fila(p, ctx.ahora)).sort((a, b) => b.creadoEl.localeCompare(a.creadoEl)),
      productos: productos.filter((p) => p.categoria === "alimento").map((p) => ({ id: p.id, nombre: p.nombre, contenidoKg: p.contenidoKg })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    };
  }),
  ferias: vista(D, async (ctx) => {
    const hoy = fechaLocal(ctx.ahora);
    const ferias = await ctx.almacen.listar("ferias");
    return { hoy, ferias, agenda: agendaDeFerias(ferias, hoy, 35).map((f) => ({ id: f.feria.id, lugar: f.feria.lugar, desde: f.feria.desde, hasta: f.feria.hasta, fecha: f.fecha, titulo: fechaLarga(f.fecha), suspendida: f.suspendida })) };
  }),
  piezas: vista(D, async (ctx) => {
    const hoy = fechaLocal(ctx.ahora);
    const [productos, ferias, piezas, sitio] = await Promise.all([ctx.almacen.listar("productos"), ctx.almacen.listar("ferias"), ctx.almacen.listar("piezas", { orden: ["creadaEl", "desc"], limite: 24 }), leerSitio(ctx.almacen)]);
    return {
      hoy, piezas,
      productos: productos.filter((p) => p.publicado).map((p) => ({ id: p.id, nombre: p.nombre, marca: p.marca, categoria: p.categoria, contenidoKg: p.contenidoKg, precio: p.precio, imagen: p.imagen })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
      ferias: agendaDeFerias(ferias, hoy, 28).filter((f) => !f.suspendida).map((f) => ({ clave: `${f.feria.id}_${f.fecha}`, lugar: f.feria.lugar, direccion: f.feria.direccion, fecha: f.fecha, desde: f.feria.desde, hasta: f.feria.hasta })),
      sitio: { whatsapp: sitio.whatsapp, instagram: sitio.instagram, horarios: sitio.horarios, zonas: sitio.zonas, textos: sitio.textosPiezas, pagina: URL_SITIO.replace(/^https?:\/\//, "") },
    };
  }),
  numeros: vista(D, async (ctx, { por }) => {
    const hoy = fechaLocal(ctx.ahora);
    const modo = por === "mes" ? "mes" as const : "semana" as const;
    const cuantos = modo === "mes" ? 6 : 8;
    const desde = modo === "mes" ? sumarDias(`${hoy.slice(0, 7)}-01`, -160) : sumarDias(lunesDe(hoy), -62);
    // Los 120 días de más son para saber quién volvió a comprar.
    const pedidos = await ctx.almacen.listar("pedidos", { donde: [["entregadoEl", ">=", `${sumarDias(desde, -120)}T00:00:00.000Z`]] });
    const enRango = pedidos.filter((p) => fechaLocal(p.entregadoEl!) >= desde);
    const costos = (await Promise.all(enRango.map((p) => ctx.almacen.leer("pedidosCostos", p.id)))).flatMap((c) => c ?? []);
    return { hoy, por: modo, ...resumir(pedidos, costos, hoy, modo, cuantos), vuelven: vuelvenEn60(pedidos, hoy) };
  }),
  ajustes: vista(D, async (ctx) => {
    const [sitio, fraccionado, usuarios] = await Promise.all([leerSitio(ctx.almacen), leerFraccionado(ctx.almacen), ctx.usuarios.listar().catch(() => null)]);
    return { sitio, fraccionado, usuarios, yo: ctx.actor.uid };
  }),
};
export type NombreVista = keyof typeof VISTAS;
export type DatosDe<N extends NombreVista> = Awaited<ReturnType<(typeof VISTAS)[N]["cargar"]>>;

export async function cargarVista(ctx: CtxPanel, nombre: NombreVista, params: Params): Promise<unknown> {
  const v = VISTAS[nombre];
  if (!v.roles.includes(ctx.actor.rol as Rol)) throw new ErrorDeNegocio("Solo puede verlo quien administra el negocio.", "sin_permiso");
  return v.cargar(ctx, params);
}

const FIJAS: Record<string, { vista: NombreVista; titulo: string }> = {
  "": { vista: "hoy", titulo: "Hoy" },
  pedidos: { vista: "pedidos", titulo: "Pedidos" },
  "pedidos/nuevo": { vista: "nuevoPedido", titulo: "Cargar pedido" },
  reparto: { vista: "reparto", titulo: "Reparto" },
  productos: { vista: "productos", titulo: "Productos y precios" },
  "productos/nuevo": { vista: "producto", titulo: "Agregar producto" },
  "productos/aumento": { vista: "aumento", titulo: "Aumentar una marca" },
  "productos/historial": { vista: "historial", titulo: "Cambios de precio" },
  "productos/lista": { vista: "lista", titulo: "Lista para WhatsApp" },
  compras: { vista: "compras", titulo: "Compras y encargos" },
  clientes: { vista: "clientes", titulo: "Clientes" },
  "clientes/nuevo": { vista: "cliente", titulo: "Agregar cliente" },
  ferias: { vista: "ferias", titulo: "Ferias" },
  piezas: { vista: "piezas", titulo: "Historias y publicaciones" },
  numeros: { vista: "numeros", titulo: "Números" },
  ajustes: { vista: "ajustes", titulo: "Ajustes" },
};
export function resolverRuta(ruta: string[]): { vista: NombreVista; titulo: string; id?: string } | null {
  const fija = FIJAS[ruta.join("/")];
  if (fija) return fija;
  if (ruta.length !== 2 || !/^[\w-]{1,80}$/.test(ruta[1])) return null;
  if (ruta[0] === "pedidos") return { vista: "pedido", titulo: "Pedido", id: ruta[1] };
  if (ruta[0] === "productos") return { vista: "producto", titulo: "Producto", id: ruta[1] };
  if (ruta[0] === "clientes") return { vista: "cliente", titulo: "Cliente", id: ruta[1] };
  return null;
}
