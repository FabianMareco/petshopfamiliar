import { z } from "zod";
import type { Rol } from "@/lib/dominio/tipos";
import { type Ctx, ErrorDeNegocio, exigir } from "@/lib/servicios/contexto";
import { fecha, id, lineaCarrito, monto, requerido, telefono, texto } from "@/lib/servicios/esquemas";
import * as g from "@/lib/servicios/gestion";
import * as ped from "@/lib/servicios/pedidos";
import * as pro from "@/lib/servicios/productos";

export interface UsuarioPanel {
  uid: string;
  nombre: string;
  correo: string;
  rol: Rol;
}
/** Lo que el panel necesita del servidor y /demo reemplaza por algo inventado. */
export interface PuertoUsuarios {
  listar(): Promise<UsuarioPanel[]>;
  invitar(u: { correo: string; nombre: string; rol: Rol }): Promise<{ enlace: string }>;
  quitar(uid: string): Promise<void>;
}
export type CtxPanel = Ctx & { usuarios: PuertoUsuarios };

interface Accion<E extends z.ZodType, S> {
  roles: Rol[];
  /** Si cambia algo que se ve en el sitio público. */
  publica: boolean;
  esquema: E;
  hacer: (ctx: CtxPanel, e: z.output<E>) => Promise<S>;
}
function accion<E extends z.ZodType, S>(roles: Rol[], publica: boolean, esquema: E, hacer: (ctx: CtxPanel, e: z.output<E>) => Promise<S>): Accion<E, S> {
  return { roles, publica, esquema, hacer };
}
const D: Rol[] = ["dueno"];
const DR: Rol[] = ["dueno", "reparto"];
const porId = z.object({ id });
const medio = z.enum(["transferencia", "efectivo"]);
/** Ninguna acción devuelve el pedido entero: el rol reparto usa varias de estas. */
const nada = async (p: Promise<unknown>) => void (await p);

export const ACCIONES = {
  pedidoManual: accion(D, true, z.object({
    clave: z.uuid(), canal: z.enum(["whatsapp", "feria", "local"]), clienteId: id.nullable(),
    nombre: requerido(80, "Poné el nombre"), telefono: z.union([z.literal(""), telefono]),
    items: z.array(lineaCarrito.extend({ precio: monto.nullable() })).min(1, "Agregá al menos un producto").max(40),
    entrega: z.object({ tipo: z.enum(["envio", "retiro_local", "retiro_feria"]), barrio: texto(60), direccion: texto(140), referencia: texto(200), fecha: fecha.nullable() }),
    envio: monto.nullable(), medio, entregadoYa: z.boolean(),
  }), ped.crearPedidoManual),
  confirmarPedido: accion(D, true, z.object({ id, envio: monto.nullable(), precios: z.array(monto.nullable()).max(40), seguirSinStock: z.boolean() }), (c, e) => nada(ped.confirmarPedido(c, e))),
  aprobarPago: accion(D, true, z.object({ id, sinComprobante: z.boolean().default(false) }), (c, e) => nada(ped.aprobarPago(c, e))),
  rechazarPago: accion(D, false, z.object({ id, motivo: requerido(200, "Contale al cliente por qué") }), (c, e) => nada(ped.rechazarPago(c, e))),
  avanzarPedido: accion(DR, false, z.object({ id, a: z.enum(["preparando", "en_reparto"]) }), (c, e) => nada(ped.avanzarPedido(c, e))),
  entregarPedido: accion(DR, false, z.object({ id, cobro: z.object({ medio, monto }).nullable() }), (c, e) => nada(ped.entregarPedido(c, e))),
  noEntregado: accion(DR, false, z.object({ id, motivo: requerido(200, "¿Qué pasó?") }), (c, e) => nada(ped.noEntregado(c, e))),
  cancelarPedido: accion(D, true, z.object({ id, motivo: texto(200).default("") }), (c, e) => nada(ped.cancelarPedido(c, e))),
  marcarReintegro: accion(D, false, porId, (c, e) => nada(ped.marcarReintegro(c, e))),
  programarEntrega: accion(D, false, z.object({ id, fecha: fecha.nullable(), orden: z.number().int().min(0).max(999).default(0) }), ped.programarEntrega),
  ordenarReparto: accion(D, false, z.object({ ids: z.array(id).max(60) }), async (c, { ids }) => {
    for (const [i, x] of ids.entries()) {
      const p = await c.almacen.leer("pedidos", x);
      if (p) await ped.programarEntrega(c, { id: x, fecha: p.entrega.fecha, orden: i + 1 });
    }
  }),
  guardarProducto: accion(D, true, pro.esquemaProducto, pro.guardarProducto),
  confirmarPrecio: accion(D, true, z.object({ id, precio: monto.min(1, "Poné el precio") }), pro.confirmarPrecio),
  cambiarStock: accion(D, true, z.object({ id, stock: z.number().int().min(0).max(9999).nullable() }), pro.cambiarStock),
  aplicarAumento: accion(D, true, pro.esquemaAumento, pro.aplicarAumento),
  deshacerAumento: accion(D, true, z.object({ loteId: id }), (c, e) => pro.deshacerAumento(c, e.loteId)),
  encenderKilo: accion(D, true, pro.esquemaKilo, pro.encenderKilo),
  apagarKilo: accion(D, true, z.object({}), (c) => pro.apagarKilo(c)),
  minimizarAvisoKilo: accion(D, false, z.object({}), (c) => g.minimizarAvisoKilo(c)),
  guardarAjustes: accion(D, true, g.esquemaAjustes, g.guardarAjustes),
  dejarAsi: accion(D, false, z.object({ clave: z.string().regex(/^[a-z]{2,20}$/) }), (c, e) => g.dejarAsi(c, e.clave)),
  guardarCliente: accion(D, false, g.esquemaCliente, g.guardarCliente),
  guardarConsumo: accion(D, false, g.esquemaConsumo, g.guardarConsumo),
  cambiarConsumo: accion(D, false, z.object({ clienteId: id, descripcion: texto(140), hacer: z.enum(["avisado", "quitar"]) }), g.cambiarConsumo),
  crearCompra: accion(D, false, g.esquemaCompra, g.crearCompra),
  cerrarCompra: accion(D, true, z.object({ id, recibida: z.boolean() }), g.cerrarCompra),
  cambiarEncargo: accion(D, false, z.object({ id, estado: z.enum(["pendiente", "pedido", "llego", "entregado", "cancelado"]) }), g.cambiarEncargo),
  guardarFeria: accion(D, true, g.esquemaFeria, g.guardarFeria),
  suspenderFeria: accion(D, true, z.object({ id, fecha, suspender: z.boolean() }), g.suspenderFeria),
  borrarFeria: accion(D, true, porId, (c, e) => c.almacen.borrar("ferias", e.id)),
  guardarPieza: accion(D, true, g.esquemaPieza, g.guardarPieza),
  piezaEnPortada: accion(D, true, z.object({ id, enPortada: z.boolean() }), (c, e) => c.almacen.actualizar("piezas", e.id, { enPortada: e.enPortada })),
  borrarPieza: accion(D, true, porId, (c, e) => c.almacen.borrar("piezas", e.id)),
  resolverArrepentimiento: accion(D, false, porId, g.resolverArrepentimiento),
  invitarUsuario: accion(D, false, z.object({ correo: z.email("Revisá el correo"), nombre: requerido(60, "Poné un nombre"), rol: z.enum(["dueno", "reparto"]) }), (c, e) => c.usuarios.invitar(e)),
  quitarUsuario: accion(D, false, z.object({ uid: id }), (c, e) => {
    exigir(e.uid !== c.actor.uid, "No te podés sacar a vos mismo.", "propio");
    return c.usuarios.quitar(e.uid);
  }),
};
export type NombreAccion = keyof typeof ACCIONES;
export type EntradaDe<N extends NombreAccion> = z.input<(typeof ACCIONES)[N]["esquema"]>;
export type SalidaDe<N extends NombreAccion> = Awaited<ReturnType<(typeof ACCIONES)[N]["hacer"]>>;

/** El mismo control para todas, en el servidor y en /demo. */
export function buscarAccion(nombre: unknown, rol: string): Accion<z.ZodType, unknown> {
  exigir(typeof nombre === "string" && Object.hasOwn(ACCIONES, nombre), "Acción desconocida.", "accion");
  const a = ACCIONES[nombre as NombreAccion] as unknown as Accion<z.ZodType, unknown>;
  if (!a.roles.includes(rol as Rol)) throw new ErrorDeNegocio("Solo puede hacerlo quien administra el negocio.", "sin_permiso");
  return a;
}
