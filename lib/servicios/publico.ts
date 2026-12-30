import type { Almacen } from "@/lib/almacen/tipos";
import { proximaFeria } from "@/lib/dominio/ferias";
import { fechaLocal } from "@/lib/dominio/formato";
import { textoSitio } from "@/lib/dominio/predeterminados";
import { disponibilidadDe } from "@/lib/dominio/stock";
import type { Categoria, Disponibilidad, Especie, Etapa, Horario, Zona } from "@/lib/dominio/tipos";
import { leerFraccionado, leerSitio } from "./contexto";

/**
 * Lo único que sale al público. Cada campo se copia a mano: si mañana se agrega uno interno
 * a Producto, no se filtra por un `...producto`.
 */
export interface ProductoPublico {
  id: string;
  nombre: string;
  slug: string;
  marca: string | null;
  categoria: Categoria;
  especie: Especie | null;
  etapa: Etapa | null;
  contenidoKg: number;
  precio: number | null;
  disponibilidad: Disponibilidad;
  imagen: string | null;
  /** Solo existe con la venta por kilo encendida. */
  precioKilo?: number;
}
export interface Catalogo {
  productos: ProductoPublico[];
  /** AAAA-MM-DD de la última revisión de precios, o null si nunca se revisaron. */
  preciosAl: string | null;
}

export async function armarCatalogo(a: Almacen, ahora: Date): Promise<Catalogo> {
  const [productos, reservas, fraccionado] = await Promise.all([
    a.listar("productos"),
    a.listar("reservas"),
    leerFraccionado(a),
  ]);
  const kilos = new Map<string, number>();
  if (fraccionado.habilitado && fraccionado.autorizacion) {
    for (const c of await a.listar("costos")) if (c.precioKilo) kilos.set(c.productoId, c.precioKilo);
  }
  const porId = new Map(reservas.map((r) => [r.id, r]));
  const publicados = productos.filter((p) => p.publicado);
  const fechas = publicados.flatMap((p) => (p.precioActualizadoEl ? [p.precioActualizadoEl] : [])).sort();
  const ultima = fechas.at(-1);
  return {
    preciosAl: ultima ? fechaLocal(ultima) : null,
    productos: publicados
      .map((p): ProductoPublico => {
        const kilo = kilos.get(p.id);
        return {
          id: p.id,
          nombre: p.nombre,
          slug: p.slug,
          marca: p.marca,
          categoria: p.categoria,
          especie: p.especie,
          etapa: p.etapa,
          contenidoKg: p.contenidoKg,
          precio: p.precioModo === "mostrar" ? p.precio : null,
          disponibilidad: disponibilidadDe(p, porId.get(p.id) ?? null, ahora),
          imagen: p.imagen,
          ...(kilo ? { precioKilo: kilo } : {}),
        };
      })
      .sort((x, y) => x.nombre.localeCompare(y.nombre, "es") || y.contenidoKg - x.contenidoKg),
  };
}

export interface SitioPublico {
  logo: string | null;
  fotoPortada1: string | null;
  fotoPortada2: string | null;
  fotoNosotros: string | null;
  whatsapp: string;
  instagram: string;
  vendedor: { razonSocial: string | null; cuit: string | null; correo: string | null; direccion: string | null; dataFiscalUrl: string | null };
  horarios: Horario[];
  zonas: Zona[];
  franjas: string[];
  minimoCompra: number | null;
  iva: number | null;
  efectivo: boolean;
  retiro: { local: boolean; feria: boolean };
  kilo: boolean;
  plazoHoras: number;
  diasGuardaComprobantes: number;
  textos: { bajada: string; nosotros: string; avisoPrecios: string; reparto: string; envioLejos: string; feriasDomingo: string };
}
export async function armarSitio(a: Almacen): Promise<SitioPublico> {
  const [s, f] = await Promise.all([leerSitio(a), leerFraccionado(a)]);
  return {
    logo: s.logo,
    fotoPortada1: s.fotoPortada1,
    fotoPortada2: s.fotoPortada2,
    fotoNosotros: s.fotoNosotros,
    whatsapp: s.whatsapp,
    instagram: s.instagram,
    vendedor: { razonSocial: s.razonSocial, cuit: s.cuit, correo: s.correo, direccion: s.direccion, dataFiscalUrl: s.dataFiscalUrl },
    horarios: s.horarios,
    zonas: s.zonas.map((z) => ({ id: z.id, barrio: z.barrio, modo: z.modo, tarifa: z.tarifa, nota: z.nota })),
    franjas: s.franjas,
    minimoCompra: s.minimoCompra,
    iva: s.iva,
    efectivo: s.mediosPago.efectivo,
    retiro: s.retiro,
    kilo: f.habilitado,
    plazoHoras: s.mediosPago.transferencia.plazoHoras,
    diasGuardaComprobantes: s.diasGuardaComprobantes,
    textos: {
      bajada: textoSitio(s, "bajada"),
      nosotros: textoSitio(s, "nosotros"),
      avisoPrecios: textoSitio(s, "avisoPrecios"),
      reparto: s.diasReparto ?? textoSitio(s, "reparto"),
      envioLejos: textoSitio(s, "envioLejos"),
      feriasDomingo: textoSitio(s, "feriasDomingo"),
    },
  };
}

export interface FeriaPublica {
  lugar: string;
  direccion: string | null;
  fecha: string;
  desde: string;
  hasta: string;
  nota: string | null;
  semanal: boolean;
}
export async function armarFerias(a: Almacen, ahora: Date): Promise<{ proxima: FeriaPublica | null; todas: FeriaPublica[] }> {
  const ferias = await a.listar("ferias");
  const hoy = fechaLocal(ahora);
  const publica = (f: (typeof ferias)[number]): FeriaPublica | null => {
    const p = proximaFeria([f], hoy);
    return p && { lugar: f.lugar, direccion: f.direccion, fecha: p.fecha, desde: f.desde, hasta: f.hasta, nota: f.nota, semanal: f.repite === "semanal" };
  };
  const todas = ferias.flatMap((f) => publica(f) ?? []).sort((x, y) => x.fecha.localeCompare(y.fecha));
  return { proxima: todas[0] ?? null, todas };
}

export async function armarPortada(a: Almacen): Promise<{ id: string; titulo: string; imagen: string }[]> {
  const piezas = await a.listar("piezas", { donde: [["enPortada", "==", true]] });
  return piezas
    .sort((x, y) => y.creadaEl.localeCompare(x.creadaEl))
    .flatMap((p) => (p.imagen ? [{ id: p.id, titulo: p.titulo, imagen: p.imagen }] : []))
    .slice(0, 3);
}
