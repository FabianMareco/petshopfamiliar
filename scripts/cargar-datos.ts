/** Carga inicial de productos, ferias, configuración y costos. Se puede correr de nuevo: no pisa lo ya cargado. */
import { existsSync, readFileSync } from "node:fs";
import { sembrarSitio } from "@/lib/servicios/siembra";
import { hayBase, obtenerAlmacen } from "@/lib/servidor/firebase";

interface CostoPlanilla {
  productoId: string;
  costoBulto: number;
  unidadesPorBulto: number;
  costoUnidad: number;
  precioKiloPlanilla: number | null;
  nota: string | null;
}
const RUTA = "data/costos.privado.json";

async function main() {
  if (!hayBase) throw new Error("No hay base configurada. Completá .env.local (ver .env.example) o levantá los emuladores.");
  const a = await obtenerAlmacen();
  console.log(`Productos, ferias y configuración: ${await sembrarSitio(a)} documentos nuevos.`);
  if (!existsSync(RUTA)) return console.log(`No está ${RUTA}: los costos se pueden cargar desde el panel.`);
  const { costos } = JSON.parse(readFileSync(RUTA, "utf8")) as { costos: CostoPlanilla[] };
  let nuevos = 0;
  for (const c of costos) {
    if (await a.leer("costos", c.productoId)) continue;
    await a.guardar("costos", c.productoId, {
      productoId: c.productoId,
      costoBulto: c.costoBulto,
      unidadesPorBulto: c.unidadesPorBulto,
      costoUnidad: c.costoUnidad,
      precioKilo: c.precioKiloPlanilla,
      proveedor: null,
      nota: c.nota,
      actualizadoEl: new Date().toISOString(),
    });
    nuevos++;
  }
  console.log(`Costos: ${nuevos} nuevos.`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
