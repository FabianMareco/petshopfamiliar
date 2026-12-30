import { kg, pesos } from "./formato";
import { TEXTOS_WHATSAPP, type ClaveWhatsapp } from "./predeterminados";
import type { Sitio } from "./tipos";

/** Lleva un teléfono argentino escrito de cualquier forma a lo que espera wa.me. */
export function telefonoWa(telefono: string): string {
  let n = telefono.replace(/\D/g, "").replace(/^00/, "");
  if (n.startsWith("54")) n = n.slice(2);
  n = n.replace(/^0/, "").replace(/^9(?=\d{10}$)/, "");
  // 11 15 5139 8590 → 11 5139 8590
  if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2");
  return `549${n}`;
}
export function telefonoValido(telefono: string): boolean {
  return /^549\d{10}$/.test(telefonoWa(telefono));
}
export function telefonoLegible(telefono: string): string {
  const n = telefonoWa(telefono).slice(3);
  return n.startsWith("11") ? `11 ${n.slice(2, 6)}-${n.slice(6)}` : n;
}
export function enlaceWa(telefono: string, mensaje?: string): string {
  const base = `https://wa.me/${telefonoWa(telefono)}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
}
export function mensajeCarrito(
  items: { nombre: string; contenidoKg: number; cantidad: number; precio: number | null; porKilo?: boolean }[],
): string {
  const lineas = items.map((i) =>
    i.porKilo
      ? `• ${i.cantidad} kg sueltos de ${i.nombre}`
      : `• ${i.cantidad} × ${i.nombre} ${kg(i.contenidoKg)}${i.precio === null ? " (consultar precio)" : ` (${pesos(i.precio)} c/u)`}`,
  );
  return `Hola, quiero hacer este pedido:\n${lineas.join("\n")}\n\nMi barrio es: `.replaceAll("\u00a0", " ");
}
export function rellenar(plantilla: string, datos: Record<string, string>): string {
  return plantilla.replace(/\{(\w+)\}/g, (_, k: string) => datos[k] ?? "").replaceAll("\u00a0", " ").trim();
}
export function completarTexto(
  sitio: Pick<Sitio, "textosWhatsapp">,
  clave: ClaveWhatsapp,
  datos: Record<string, string>,
): string {
  const plantilla = sitio.textosWhatsapp[clave]?.trim() || TEXTOS_WHATSAPP[clave];
  return rellenar(plantilla, datos);
}
