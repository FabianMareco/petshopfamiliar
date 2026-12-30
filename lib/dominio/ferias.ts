import { diaDeSemana, sumarDias } from "./formato";
import type { Feria } from "./tipos";

export interface FechaDeFeria {
  feria: Feria;
  fecha: string;
  suspendida: boolean;
}
export function fechasDeFeria(feria: Feria, desde: string, dias: number): FechaDeFeria[] {
  const hasta = sumarDias(desde, dias);
  const fechas: string[] = [];
  if (feria.repite === "semanal") {
    let f = feria.fecha;
    if (f < desde) {
      const salto = (diaDeSemana(feria.fecha) - diaDeSemana(desde) + 7) % 7;
      f = sumarDias(desde, salto);
    }
    for (; f <= hasta; f = sumarDias(f, 7)) fechas.push(f);
  } else if (feria.fecha >= desde && feria.fecha <= hasta) {
    fechas.push(feria.fecha);
  }
  return fechas.map((fecha) => ({ feria, fecha, suspendida: feria.suspendidas.includes(fecha) }));
}
export function agendaDeFerias(ferias: Feria[], desde: string, dias = 35): FechaDeFeria[] {
  return ferias
    .flatMap((f) => fechasDeFeria(f, desde, dias))
    .sort((a, b) => `${a.fecha}${a.feria.desde}`.localeCompare(`${b.fecha}${b.feria.desde}`));
}
export function proximaFeria(ferias: Feria[], desde: string): FechaDeFeria | null {
  return agendaDeFerias(ferias, desde).find((f) => !f.suspendida) ?? null;
}
