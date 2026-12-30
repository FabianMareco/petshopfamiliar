import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Atras, WhatsApp } from "@/componentes/Iconos";
import { BotonAgregar } from "@/componentes/publico/BotonAgregar";
import { Calculadora } from "@/componentes/publico/Calculadora";
import { FotoProducto } from "@/componentes/publico/FotoProducto";
import { EstadoStock } from "@/componentes/publico/TarjetaProducto";
import { DatosEstructurados, datosProducto } from "@/componentes/publico/DatosEstructurados";
import { sinImpuestos } from "@/lib/dominio/calculos";
import { fechaCorta, kg, pesos } from "@/lib/dominio/formato";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import { catalogoPublico, sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await catalogoPublico()).productos.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await catalogoPublico()).productos.find((x) => x.slug === slug);
  if (!p) return {};
  const titulo = `${p.nombre} ${kg(p.contenidoKg)}`;
  return {
    title: titulo,
    description: `${titulo}${p.precio ? ` a ${pesos(p.precio)}` : ""}. Te lo llevamos a tu casa en Lomas del Mirador y alrededores.`,
    alternates: { canonical: `/productos/${slug}` },
  };
}

export default async function FichaProducto({ params }: Props) {
  const { slug } = await params;
  const [{ productos, preciosAl }, sitio] = await Promise.all([catalogoPublico(), sitioPublico()]);
  const p = productos.find((x) => x.slug === slug);
  if (!p) notFound();
  const presentaciones = productos.filter((x) => x.nombre === p.nombre && x.marca === p.marca);
  const nombre = `${p.nombre} ${kg(p.contenidoKg)}`;
  const etiquetas = [p.categoria === "piedras" ? "Piedras sanitarias" : "Alimento balanceado", p.especie && `Para ${p.especie}`, p.etapa && { cachorro: p.especie === "gato" ? "Gatito" : "Cachorro", adulto: "Adulto", senior: "Senior" }[p.etapa]].filter(Boolean);
  return (
    <>
      <DatosEstructurados datos={datosProducto(p)} />
      <div className="contenedor pt-4">
        <Link href="/productos" className="enlace inline-flex min-h-12 items-center gap-2"><Atras className="size-5" /> Todos los productos</Link>
      </div>
      <div className="contenedor grid gap-8 pb-16 pt-4 md:grid-cols-2 md:gap-14 md:pb-24">
        <div className="relative aspect-square rounded-grande bg-blanco">
          <div className="absolute inset-8 sm:inset-14"><FotoProducto producto={p} tamano="(min-width: 768px) 50vw, 100vw" prioridad /></div>
        </div>
        <div className="self-center">
          <p className="text-gris">{etiquetas.join(" · ")}</p>
          <h1 className="mt-2 text-seccion">{nombre}</h1>
          <div className="mt-3"><EstadoStock valor={p.disponibilidad} /></div>
          {presentaciones.length > 1 && (
            <nav className="mt-6" aria-label="Otras presentaciones">
              <p className="mb-2 font-bold">Tamaño</p>
              <div className="flex flex-wrap gap-2">
                {presentaciones.map((x) => (
                  <Link key={x.id} href={`/productos/${x.slug}`} className="chip" aria-current={x.id === p.id ? "page" : undefined}>{kg(x.contenidoKg)}</Link>
                ))}
              </div>
            </nav>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {p.precio === null ? (
              <p className="text-grande font-bold">Consultar precio</p>
            ) : (
              <p className="precio text-seccion">{pesos(p.precio)}</p>
            )}
            <BotonAgregar producto={p} />
          </div>
          {p.precio !== null && sitio.iva !== null && <p className="numeros mt-2 text-gris">Precio sin impuestos nacionales: {pesos(sinImpuestos(p.precio, sitio.iva))}</p>}
          {p.precioKilo && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-medio bg-blanco p-4">
              <p><strong className="numeros">{pesos(p.precioKilo)}</strong> por kilo suelto</p>
              <BotonAgregar producto={p} porKilo />
            </div>
          )}
          <p className="mt-4 text-chico text-gris">
            Precio final, en pesos. {preciosAl && `Actualizado el ${fechaCorta(preciosAl)}. `}{sitio.textos.avisoPrecios}
          </p>
          {p.disponibilidad !== "en_stock" && (
            <p className="mt-3">{p.disponibilidad === "por_pedido" ? "Hoy no lo tenemos: lo encargamos y te avisamos cuándo llega." : "Agregalo igual: te confirmamos si está antes de que pagues."}</p>
          )}
          <a className="enlace mt-4 inline-flex min-h-12 items-center gap-2" href={enlaceWa(sitio.whatsapp, `Hola, quiero consultar por ${nombre}.`.replaceAll("\u00a0", " "))}>
            <WhatsApp className="size-5" /> Consultar por este producto
          </a>
        </div>
      </div>
      {p.categoria === "alimento" && <Calculadora kilosIniciales={p.contenidoKg} producto={{ id: p.id, nombre }} />}
    </>
  );
}
