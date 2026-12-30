/** Copia semanal de Firestore a un archivo local. Tiene datos personales: guardala en un lugar privado. */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Coleccion } from "@/lib/dominio/tipos";
import { hayBase, obtenerAlmacen } from "@/lib/servidor/firebase";

const COLECCIONES: Coleccion[] = ["productos", "costos", "historialPrecios", "pedidos", "pedidosCostos", "reservas", "comprobantes", "clientes", "encargos", "compras", "ferias", "piezas", "arrepentimientos", "configuracion", "contadores"];
async function main() {
  if (!hayBase) throw new Error("No hay base configurada.");
  const a = await obtenerAlmacen();
  const copia: Record<string, unknown[]> = {};
  for (const c of COLECCIONES) copia[c] = await a.listar(c);
  mkdirSync(".datos-locales/copias", { recursive: true });
  const ruta = `.datos-locales/copias/${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(ruta, JSON.stringify(copia, null, 1), { mode: 0o600 });
  console.log(`Copia guardada en ${ruta}`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
