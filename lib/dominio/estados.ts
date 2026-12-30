import type { EstadoPedido, Pedido } from "./tipos";

export const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  a_confirmar: ["esperando_pago", "preparando", "cancelado"],
  esperando_pago: ["comprobante_enviado", "pagado", "vencido", "cancelado"],
  comprobante_enviado: ["pagado", "esperando_pago", "cancelado"],
  pagado: ["preparando", "cancelado"],
  preparando: ["en_reparto", "entregado", "cancelado"],
  en_reparto: ["entregado", "no_entregado", "cancelado"],
  no_entregado: ["en_reparto", "cancelado"],
  vencido: ["esperando_pago", "cancelado"],
  entregado: [],
  cancelado: [],
};
export const NOMBRE_ESTADO: Record<EstadoPedido, string> = {
  a_confirmar: "Para confirmar",
  esperando_pago: "Esperando la transferencia",
  comprobante_enviado: "Comprobante en revisión",
  pagado: "Pagado",
  preparando: "Preparando",
  en_reparto: "En camino",
  entregado: "Entregado",
  vencido: "Vencido",
  cancelado: "Cancelado",
  no_entregado: "No se pudo entregar",
};
/** Al cliente se le habla distinto que en el panel. */
export function nombreParaCliente(estado: EstadoPedido): string {
  return estado === "a_confirmar" ? "Lo estamos revisando" : NOMBRE_ESTADO[estado];
}
/** Cuánto se llenó la bolsa del seguimiento. */
export const NIVEL_ESTADO: Record<EstadoPedido, number> = {
  a_confirmar: 0.12,
  esperando_pago: 0.28,
  comprobante_enviado: 0.42,
  pagado: 0.56,
  preparando: 0.7,
  en_reparto: 0.86,
  entregado: 1,
  vencido: 0.04,
  cancelado: 0.04,
  no_entregado: 0.7,
};

/** El vencimiento se calcula al mirar, no con una tarea programada. */
export function estadoEfectivo(p: Pick<Pedido, "estado" | "venceEl">, ahora: Date): EstadoPedido {
  if (p.estado === "esperando_pago" && p.venceEl && Date.parse(p.venceEl) <= ahora.getTime()) return "vencido";
  return p.estado;
}
export function puedePasar(desde: EstadoPedido, hacia: EstadoPedido): boolean {
  return TRANSICIONES[desde].includes(hacia);
}
export function estaCerrado(estado: EstadoPedido): boolean {
  return estado === "entregado" || estado === "cancelado" || estado === "vencido";
}
