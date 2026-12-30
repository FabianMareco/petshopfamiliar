import { sumarDias } from "./formato";

export const DIAS_DE_ANTICIPO = 5;

export function duracionDias(contenidoKg: number, gramosPorDia: number): number {
  if (!(contenidoKg > 0) || !(gramosPorDia > 0)) return 0;
  // Se pasa a gramos enteros antes de dividir: 1.8 * 1000 no es exacto en coma flotante.
  return Math.floor(Math.round(contenidoKg * 1000) / gramosPorDia);
}
export function fechasDeConsumo(desde: string, contenidoKg: number, gramosPorDia: number) {
  const dias = duracionDias(contenidoKg, gramosPorDia);
  const terminaEl = sumarDias(desde, dias);
  return { dias, terminaEl, avisarEl: sumarDias(terminaEl, -DIAS_DE_ANTICIPO) };
}
export function ganancia(precio: number | null, costoUnidad: number | null) {
  if (precio === null || costoUnidad === null || precio <= 0) return null;
  const pesos = precio - costoUnidad;
  return { pesos, fraccion: pesos / precio };
}
export function costoPorUnidad(costoBulto: number, unidadesPorBulto: number): number {
  return Math.round(costoBulto / Math.max(1, unidadesPorBulto));
}
/** Redondea al múltiplo más cercano; nunca devuelve cero para un precio que existe. */
export function redondearA(monto: number, multiplo: number): number {
  if (multiplo <= 1) return Math.round(monto);
  return Math.max(multiplo, Math.round(monto / multiplo) * multiplo);
}
export function conAumento(monto: number, porcentaje: number, redondeo: number): number {
  return redondearA(monto * (1 + porcentaje / 100), redondeo);
}
/** Lo que pide informar la Resolución 4/2025 al lado del precio final. */
export function sinImpuestos(precio: number, iva: number): number {
  return Math.round(precio / (1 + iva / 100));
}
/** null si falta algún precio: un total incompleto no es un total. */
export function subtotalDe(items: { precio: number | null; cantidad: number }[]): number | null {
  let suma = 0;
  for (const { precio, cantidad } of items) {
    if (precio === null) return null;
    suma += precio * cantidad;
  }
  return suma;
}
