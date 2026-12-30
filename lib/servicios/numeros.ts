import { diasEntre, fechaLocal, lunesDe, sumarDias } from "@/lib/dominio/formato";
import type { CostosPedido, Pedido } from "@/lib/dominio/tipos";

const diaDe = (p: Pedido) => fechaLocal(p.entregadoEl ?? p.creadoEl);
const entregados = (pedidos: Pedido[]) => pedidos.filter((p) => p.estado === "entregado");

/** Métrica principal: pedidos entregados por semana. */
export function entregadosEnSemana(pedidos: Pedido[], hoy: string, semanasAtras = 0): number {
  const desde = sumarDias(lunesDe(hoy), -7 * semanasAtras);
  const hasta = sumarDias(desde, 6);
  return entregados(pedidos).filter((p) => diaDe(p) >= desde && diaDe(p) <= hasta).length;
}
/**
 * Métrica de apoyo: qué parte vuelve a comprar dentro de los 60 días. Quien compró una sola vez
 * hace menos de 60 días todavía puede volver, así que no cuenta ni a favor ni en contra.
 */
export function vuelvenEn60(pedidos: Pedido[], hoy: string): { vuelven: number; total: number } {
  const porCliente = new Map<string, string[]>();
  for (const p of entregados(pedidos)) porCliente.set(p.clienteId, [...(porCliente.get(p.clienteId) ?? []), diaDe(p)]);
  let vuelven = 0;
  let total = 0;
  for (const dias of porCliente.values()) {
    dias.sort();
    const volvio = dias.some((d, i) => i > 0 && diasEntre(dias[i - 1], d) <= 60);
    if (volvio) vuelven++;
    if (volvio || diasEntre(dias[0], hoy) > 60) total++;
  }
  return { vuelven, total };
}
export interface Periodo { clave: string; ventas: number; ganancia: number; pedidos: number }
export function gananciaDe(p: Pedido, costos: CostosPedido | undefined): { pesos: number; completa: boolean } {
  let costo = 0;
  let completa = true;
  p.items.forEach((i, n) => {
    const c = costos?.items[n]?.costoUnidad ?? null;
    if (c === null) completa = false;
    else costo += c * i.cantidad;
  });
  // Sin un costo no se puede saber: se suma la venta en ventas, pero no en ganancia.
  return completa ? { pesos: (p.total ?? 0) - costo, completa } : { pesos: 0, completa };
}
export function resumir(pedidos: Pedido[], costos: CostosPedido[], hoy: string, por: "semana" | "mes", cuantos: number) {
  const mapa = new Map(costos.map((c) => [c.id, c]));
  const claveDe = (d: string) => (por === "semana" ? lunesDe(d) : d.slice(0, 7));
  const claves: string[] = [];
  if (por === "semana") for (let i = cuantos - 1; i >= 0; i--) claves.push(sumarDias(lunesDe(hoy), -7 * i));
  else {
    const [a, m] = hoy.split("-").map(Number);
    for (let i = cuantos - 1; i >= 0; i--) claves.push(new Date(Date.UTC(a, m - 1 - i, 1)).toISOString().slice(0, 7));
  }
  const periodos = new Map<string, Periodo>(claves.map((clave) => [clave, { clave, ventas: 0, ganancia: 0, pedidos: 0 }]));
  const productos = new Map<string, { nombre: string; unidades: number; ventas: number }>();
  const zonas = new Map<string, { nombre: string; pedidos: number; ventas: number }>();
  let sinCosto = 0;
  for (const p of entregados(pedidos)) {
    const t = periodos.get(claveDe(diaDe(p)));
    if (!t) continue;
    const g = gananciaDe(p, mapa.get(p.id));
    if (!g.completa) sinCosto++;
    t.pedidos++;
    t.ventas += p.total ?? 0;
    t.ganancia += g.pesos;
    for (const i of p.items) {
      const k = `${i.productoId}${i.porKilo ? "~kg" : ""}`;
      const x = productos.get(k) ?? { nombre: `${i.nombre} ${i.porKilo ? "por kilo" : `${String(i.contenidoKg).replace(".", ",")} kg`}`, unidades: 0, ventas: 0 };
      productos.set(k, { ...x, unidades: x.unidades + i.cantidad, ventas: x.ventas + (i.precio ?? 0) * i.cantidad });
    }
    const z = p.entrega.tipo === "envio" ? p.entrega.barrio || "Sin barrio" : p.canal === "feria" || p.entrega.tipo === "retiro_feria" ? "Feria" : "Local";
    const y = zonas.get(z) ?? { nombre: z, pedidos: 0, ventas: 0 };
    zonas.set(z, { ...y, pedidos: y.pedidos + 1, ventas: y.ventas + (p.total ?? 0) });
  }
  const orden = <T extends { ventas: number }>(m: Map<string, T>) => [...m.values()].sort((a, b) => b.ventas - a.ventas).slice(0, 8);
  return { periodos: [...periodos.values()], productos: orden(productos), zonas: orden(zonas), sinCosto };
}
