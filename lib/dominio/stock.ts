import type { Disponibilidad, Producto, Reserva } from "./tipos";

/** Una reserva vencida cuenta como libre aunque nadie haya entrado al panel. */
export function reservado(reserva: Reserva | null, ahora: Date, exceptoPedido?: string): number {
  if (!reserva) return 0;
  return Object.entries(reserva.porPedido)
    .filter(([id, r]) => id !== exceptoPedido && (r.venceEl === null || Date.parse(r.venceEl) > ahora.getTime()))
    .reduce((suma, [, r]) => suma + r.cantidad, 0);
}
export function disponible(producto: Producto, reserva: Reserva | null, ahora: Date): number | null {
  return producto.stock === null ? null : Math.max(0, producto.stock - reservado(reserva, ahora));
}
export function disponibilidadDe(producto: Producto, reserva: Reserva | null, ahora: Date): Disponibilidad {
  const libres = disponible(producto, reserva, ahora);
  if (libres === null) return producto.disponibilidad === "en_stock" ? "consultar" : producto.disponibilidad;
  return libres > 0 ? "en_stock" : "por_pedido";
}
