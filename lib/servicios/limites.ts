import type { Almacen } from "@/lib/almacen/tipos";
import { exigir } from "./contexto";

/** Ventana fija. Suficiente para frenar abusos sin sumar otro servicio. */
export async function consumirLimite(almacen: Almacen, clave: string, maximo: number, minutos: number, ahora: Date) {
  await almacen.transaccion(async (tx) => {
    const l = await tx.leer("limites", clave);
    const vigente = l && Date.parse(l.hasta) > ahora.getTime();
    const cuenta = vigente ? l.cuenta + 1 : 1;
    exigir(cuenta <= maximo, "Hiciste muchos intentos seguidos. Esperá un rato y probá de nuevo.", "limite");
    tx.guardar("limites", clave, {
      cuenta,
      hasta: vigente ? l.hasta : new Date(ahora.getTime() + minutos * 60_000).toISOString(),
    });
  });
}
