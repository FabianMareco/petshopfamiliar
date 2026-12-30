import type { EstadoPago, EstadoPedido, MedioId, Pedido, Sitio } from "@/lib/dominio/tipos";

export interface ResultadoDeCobro {
  estado: EstadoPedido;
  pago: Partial<Pedido["pago"]> & { estado: EstadoPago };
  venceEl: string | null;
  /** Qué hacer con la mercadería en este paso. */
  stock: "reservar" | "descontar" | "nada";
}

/**
 * Todo cobro pasa por acá. Mercado Pago se suma como una tercera implementación:
 * `iniciar` crearía la preferencia, `confirmar` se llamaría desde su webhook y `reintegrar`
 * pediría la devolución. Ni los estados del pedido ni el panel cambian.
 */
export interface MedioDePago {
  id: MedioId;
  nombre: string;
  disponible(sitio: Sitio): boolean;
  /** El total está cerrado: qué pasa ahora. */
  iniciar(pedido: Pedido, sitio: Sitio, ahora: Date): ResultadoDeCobro;
  /** La plata entró. */
  confirmar(pedido: Pedido, por: string, ahora: Date): ResultadoDeCobro;
  /** Se canceló un pedido ya cobrado. */
  reintegrar(pedido: Pedido): EstadoPago;
}

const transferencia: MedioDePago = {
  id: "transferencia",
  nombre: "Transferencia",
  disponible: () => true,
  iniciar: (_p, sitio, ahora) => ({
    estado: "esperando_pago",
    pago: { estado: "pendiente" },
    venceEl: new Date(ahora.getTime() + sitio.mediosPago.transferencia.plazoHoras * 3_600_000).toISOString(),
    stock: "reservar",
  }),
  confirmar: (p, por, ahora) => ({
    estado: "pagado",
    pago: { estado: "aprobado", monto: p.total, aprobadoPor: por, aprobadoEl: ahora.toISOString(), motivoRechazo: null },
    venceEl: null,
    stock: "descontar",
  }),
  reintegrar: (p) => (p.pago.estado === "aprobado" ? "reintegro_pendiente" : p.pago.estado),
};

const efectivo: MedioDePago = {
  id: "efectivo",
  nombre: "Efectivo al recibir",
  disponible: (sitio) => sitio.mediosPago.efectivo,
  iniciar: () => ({ estado: "preparando", pago: { estado: "pendiente" }, venceEl: null, stock: "descontar" }),
  confirmar: (p, por, ahora) => ({
    estado: "entregado",
    pago: { estado: "aprobado", monto: p.total, aprobadoPor: por, aprobadoEl: ahora.toISOString() },
    venceEl: null,
    stock: "nada",
  }),
  reintegrar: (p) => (p.pago.estado === "aprobado" ? "reintegro_pendiente" : p.pago.estado),
};

export const MEDIOS: Record<MedioId, MedioDePago> = { transferencia, efectivo };
