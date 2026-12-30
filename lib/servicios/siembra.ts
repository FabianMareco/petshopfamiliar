import planilla from "@/data/productos.json";
import type { Almacen } from "@/lib/almacen/tipos";
import { aSlug } from "@/lib/dominio/formato";
import { FERIAS_INICIALES, FRACCIONADO_INICIAL, SITIO_INICIAL } from "@/lib/dominio/predeterminados";
import type { Producto } from "@/lib/dominio/tipos";

export const PRODUCTOS_INICIALES: Producto[] = planilla.productos.map((p) => ({
  id: p.id,
  nombre: p.nombre,
  slug: aSlug(`${p.nombre} ${String(p.contenidoKg).replace(".", "-")} kg`),
  marca: p.marca,
  categoria: p.categoria as Producto["categoria"],
  especie: p.especie as Producto["especie"],
  etapa: p.etapa as Producto["etapa"],
  contenidoKg: p.contenidoKg,
  precio: p.precio,
  precioModo: p.precioModo as Producto["precioModo"],
  precioLeido: "precioLeido" in p ? (p.precioLeido ?? null) : null,
  precioRevisado: p.precioRevisado,
  precioActualizadoEl: null,
  notaInterna: p.notaInterna,
  stock: null,
  stockMinimo: null,
  disponibilidad: p.disponibilidad as Producto["disponibilidad"],
  imagen: p.imagen,
  publicado: p.publicado,
}));

/** No pisa nada: lo que la familia ya haya cambiado queda como está. */
export async function sembrarSitio(a: Almacen): Promise<number> {
  let nuevos = 0;
  const siFalta = async (existe: Promise<unknown>, guardar: () => Promise<void>) => {
    if (await existe) return;
    await guardar();
    nuevos++;
  };
  for (const p of PRODUCTOS_INICIALES) await siFalta(a.leer("productos", p.id), () => a.guardar("productos", p.id, p));
  for (const f of FERIAS_INICIALES) await siFalta(a.leer("ferias", f.id), () => a.guardar("ferias", f.id, f));
  await siFalta(a.leer("configuracion", "sitio"), () => a.guardar("configuracion", "sitio", SITIO_INICIAL));
  await siFalta(a.leer("configuracion", "fraccionado"), () => a.guardar("configuracion", "fraccionado", FRACCIONADO_INICIAL));
  return nuevos;
}
