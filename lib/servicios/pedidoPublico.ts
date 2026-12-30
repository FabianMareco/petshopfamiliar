import { estadoEfectivo } from "@/lib/dominio/estados";
import type { EstadoPago, EstadoPedido, ItemPedido, MedioId, Pedido, Sitio, TipoEntrega } from "@/lib/dominio/tipos";

/** Lo que ve el cliente de su propio pedido. Sin nombres de la familia ni datos internos de stock. */
export interface PedidoCliente {
  id: string;
  numero: string;
  token: string;
  estado: EstadoPedido;
  creadoEl: string;
  venceEl: string | null;
  items: ItemPedido[];
  subtotal: number | null;
  envio: number | null;
  total: number | null;
  medio: MedioId;
  estadoPago: EstadoPago;
  motivoRechazo: string | null;
  faltaConfirmar: Pedido["motivosRevision"];
  entrega: { tipo: TipoEntrega; barrio: string; direccion: string; fecha: string | null };
  historial: { estado: EstadoPedido; fecha: string }[];
  /** Solo mientras hay que transferir. */
  transferencia: { alias: string; titular: string } | null;
}
export function paraCliente(p: Pedido, sitio: Sitio, ahora: Date): PedidoCliente {
  const estado = estadoEfectivo(p, ahora);
  const { alias, titular } = sitio.mediosPago.transferencia;
  return {
    id: p.id,
    numero: p.numero,
    token: p.token,
    estado,
    creadoEl: p.creadoEl,
    venceEl: estado === "esperando_pago" ? p.venceEl : null,
    items: p.items.map((i) => ({ productoId: i.productoId, nombre: i.nombre, contenidoKg: i.contenidoKg, precio: i.precio, cantidad: i.cantidad, porKilo: i.porKilo })),
    subtotal: p.subtotal,
    envio: p.envio,
    total: p.total,
    medio: p.pago.medio,
    estadoPago: p.pago.estado,
    motivoRechazo: estado === "esperando_pago" ? p.pago.motivoRechazo : null,
    faltaConfirmar: estado === "a_confirmar" ? p.motivosRevision : [],
    entrega: { tipo: p.entrega.tipo, barrio: p.entrega.barrio, direccion: p.entrega.direccion, fecha: p.entrega.fecha },
    historial: p.historial.map((h) => ({ estado: h.estado, fecha: h.fecha })),
    transferencia: estado === "esperando_pago" && alias && titular ? { alias, titular } : null,
  };
}
/** Para compartir: ni dirección, ni teléfono, ni nombre, ni montos. */
export function paraSeguimiento(p: Pedido, ahora: Date) {
  return {
    numero: p.numero,
    estado: estadoEfectivo(p, ahora),
    barrio: p.entrega.tipo === "envio" ? p.entrega.barrio : "",
    fecha: p.entrega.fecha,
    historial: p.historial.map((h) => ({ estado: h.estado, fecha: h.fecha })),
  };
}
