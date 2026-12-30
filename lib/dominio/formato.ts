export const ZONA_HORARIA = "America/Argentina/Buenos_Aires";

const numeros = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const kilos = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

/** `$ 63.000`, con espacio que no se corta al final del renglón. */
export function pesos(monto: number): string {
  const signo = monto < 0 ? "-" : "";
  return `${signo}$\u00a0${numeros.format(Math.abs(Math.round(monto)))}`;
}
export function kg(contenido: number): string {
  return `${kilos.format(contenido)}\u00a0kg`;
}
export function porcentaje(fraccion: number): string {
  return `${(fraccion * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}\u00a0%`;
}

/** Fecha del calendario argentino, AAAA-MM-DD, sin importar dónde corra el servidor. */
export function fechaLocal(instante: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instante));
}
/** Las fechas AAAA-MM-DD se operan en UTC: son días de calendario, no instantes. */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}
/** 0 = domingo. */
export function diaDeSemana(fecha: string): number {
  return new Date(`${fecha}T00:00:00Z`).getUTCDay();
}
export function lunesDe(fecha: string): string {
  return sumarDias(fecha, -((diaDeSemana(fecha) + 6) % 7));
}
export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${fecha}T00:00:00Z`));
}
export function fechaCorta(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", day: "numeric", month: "long" }).format(
    new Date(`${fecha}T00:00:00Z`),
  );
}
export function fechaHora(instante: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: ZONA_HORARIA,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(instante));
}
/** «09:00» → «9», «14:30» → «14:30». */
export function hora(h: string): string {
  return h.replace(/^0/, "").replace(/:00$/, "");
}
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
/** Sin tildes, mayúsculas ni signos. Para comparar barrios y buscar. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9.,]+/g, " ")
    .trim();
}
export function aSlug(texto: string): string {
  return normalizar(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
