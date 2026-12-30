import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bandeja, EscenaPlato, EscenaPuerta, Gato, Perro } from "@/componentes/Dibujos";
import { Flecha, WhatsApp } from "@/componentes/Iconos";
import { BolsaConScroll } from "@/componentes/publico/BolsaConScroll";
import { BuscadorBarrio } from "@/componentes/publico/BuscadorBarrio";
import { Calculadora } from "@/componentes/publico/Calculadora";
import { DatosEstructurados, datosNegocio } from "@/componentes/publico/DatosEstructurados";
import { FormularioEncargo } from "@/componentes/publico/FormularioEncargo";
import { DatosFeria } from "@/componentes/publico/ProximaFeria";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import { catalogoPublico, feriasPublicas, portadaPublica, sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Inicio() {
  const [{ productos }, sitio, { proxima }, piezas] = await Promise.all([catalogoPublico(), sitioPublico(), feriasPublicas(), portadaPublica()]);
  const marcas = [...new Set(productos.flatMap((p) => p.marca ?? []))];
  const cuantos = (f: (p: (typeof productos)[number]) => boolean) => productos.filter(f).length;
  const paneles = [
    { href: "/productos?para=perro", nombre: "Perro", n: cuantos((p) => p.especie === "perro"), Dibujo: Perro, clase: "bg-azul text-blanco" },
    { href: "/productos?para=gato", nombre: "Gato", n: cuantos((p) => p.especie === "gato" && p.categoria === "alimento"), Dibujo: Gato, clase: "bg-naranja text-tinta" },
    { href: "/productos?para=piedras", nombre: "Piedras", n: cuantos((p) => p.categoria === "piedras"), Dibujo: Bandeja, clase: "bg-tinta text-blanco" },
  ];
  return (
    <>
      <DatosEstructurados datos={datosNegocio(sitio)} />
      <div id="recorrido" className="relative">
        <section className="contenedor grid items-center gap-10 pb-14 pt-8 sm:pt-14 lg:min-h-[calc(100svh-9rem)] lg:grid-cols-[1fr_20rem] lg:pb-20 xl:grid-cols-[1fr_24rem]">
          <div>
            <h1 className="text-titular">
              ¿Queda poca comida?{" "}
              <span className="capsula" aria-hidden="true">{sitio.fotoPortada1 ? <Image src={sitio.fotoPortada1} alt="" fill sizes="16rem" className="object-cover" preload /> : <EscenaPlato />}</span>{" "}
              Te la llevamos{" "}
              <span className="capsula" aria-hidden="true">{sitio.fotoPortada2 ? <Image src={sitio.fotoPortada2} alt="" fill sizes="16rem" className="object-cover" preload /> : <EscenaPuerta />}</span>
            </h1>
            <p className="mt-6 max-w-texto text-medio">{sitio.textos.bajada}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/productos" className="boton boton-azul">Ver productos <Flecha className="size-5" /></Link>
              <a href={enlaceWa(sitio.whatsapp, "Hola, quiero hacer un pedido.")} className="boton boton-borde"><WhatsApp className="size-5" /> Pedir por WhatsApp</a>
            </div>
          </div>
          <BolsaConScroll className="mx-auto w-52 sm:w-64 lg:hidden" />
        </section>

        {/* En pantallas anchas la bolsa acompaña el recorrido, vaciándose, hasta la calculadora. */}
        <div className="pointer-events-none absolute inset-0 z-10 hidden lg:block">
          <div className="contenedor flex h-full justify-end">
            <BolsaConScroll className="sticky top-28 h-fit w-80 pb-8 pt-6 xl:w-96" />
          </div>
        </div>

        <section aria-label="Marcas que vendemos" className="overflow-hidden bg-naranja py-4">
          <p className="sr-only">{marcas.join(", ")}</p>
          <div className="flex w-max animate-marquesina motion-reduce:w-full motion-reduce:flex-wrap" aria-hidden="true">
            {[0, 1].map((v) => (
              <ul key={v} className={`flex shrink-0 font-titulo text-grande font-bold ${v ? "motion-reduce:hidden" : "motion-reduce:flex-wrap"}`}>
                {marcas.map((m) => <li key={m} className="px-6">{m}</li>)}
              </ul>
            ))}
          </div>
        </section>

        <section className="contenedor bloque" aria-labelledby="titulo-quien">
          <h2 id="titulo-quien" className="text-seccion">¿Para quién es?</h2>
          <ul className="mt-8 grid gap-3 md:grid-cols-3 lg:mr-88 lg:gap-4 xl:mr-104">
            {paneles.map(({ href, nombre, n, Dibujo, clase }) => (
              <li key={nombre}>
                <Link href={href} className={`group relative flex h-40 overflow-hidden rounded-grande p-6 md:h-80 ${clase}`}>
                  <span>
                    <span className="block font-titulo text-seccion font-bold">{nombre}</span>
                    <span className="mt-1 flex items-center gap-2">{n} productos <Flecha className="size-5 transition-transform duration-150 ease-out group-hover:translate-x-1" /></span>
                  </span>
                  <Dibujo className="absolute -bottom-6 -right-2 h-36 md:-bottom-6 md:right-0 md:h-48" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Calculadora />

      <section className="contenedor bloque grid gap-10 lg:grid-cols-2 lg:gap-16" aria-labelledby="titulo-encargo">
        <div>
          <h2 id="titulo-encargo" className="text-seccion">¿No está tu marca?</h2>
          <p className="mt-4 max-w-texto text-medio">La que no tenemos, la conseguimos. Contanos cuál es y te pasamos el precio.</p>
        </div>
        <FormularioEncargo whatsapp={sitio.whatsapp} />
      </section>

      <section className="oscuro bg-azul text-blanco" aria-labelledby="titulo-zonas">
        <div className="contenedor bloque grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="titulo-zonas" className="text-seccion">Hasta dónde llegamos sin cargo</h2>
            <ul className="mt-6 font-titulo text-grande font-bold">
              {sitio.zonas.filter((z) => z.modo === "sin_cargo").map((z) => <li key={z.id} className="border-b border-blanco/25 py-3">{z.barrio}</li>)}
              {sitio.zonas.filter((z) => z.modo !== "sin_cargo" && z.nota).map((z) => (
                <li key={z.id} className="py-3">{z.barrio}<span className="mt-1 block font-texto text-base font-normal">{z.nota}</span></li>
              ))}
            </ul>
          </div>
          <BuscadorBarrio zonas={sitio.zonas} whatsapp={sitio.whatsapp} textoLejos={sitio.textos.envioLejos} />
        </div>
      </section>

      <section className="bg-naranja" aria-labelledby="titulo-feria">
        <div className="contenedor bloque grid gap-8 lg:grid-cols-2 lg:gap-16">
          <h2 id="titulo-feria" className="text-seccion">Nos vemos en la feria</h2>
          <div>
            {proxima ? <DatosFeria feria={proxima} /> : <p className="text-medio">Los fines de semana solemos estar en ferias de la zona. Preguntanos dónde nos encontrás.</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={enlaceWa(sitio.whatsapp, "Hola, ¿en qué feria los encuentro este fin de semana?")} className="boton bg-tinta text-blanco"><WhatsApp className="size-5" /> Confirmar por WhatsApp</a>
              <Link href="/ferias" className="boton boton-borde">Ver todas las ferias</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="contenedor bloque grid items-center gap-10 lg:grid-cols-[3fr_2fr] lg:gap-16" aria-labelledby="titulo-familia">
        <div>
          <h2 id="titulo-familia" className="text-seccion">Somos una familia</h2>
          <div className="mt-5 max-w-texto space-y-4 text-medio">
            {sitio.textos.nosotros.split(/\n\s*\n/).map((t) => <p key={t}>{t}</p>)}
          </div>
          <Link href="/nosotros" className="enlace mt-5 inline-flex min-h-12 items-center">Conocenos</Link>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-grande bg-azul-claro">
          {sitio.fotoNosotros ? <Image src={sitio.fotoNosotros} alt="Nuestro trabajo en Pet Shop Family" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" /> : (
            <div className="flex h-full items-end justify-center gap-2 px-6"><Perro className="-mb-6 w-3/5" /><Gato className="-mb-8 w-3/5" /></div>
          )}
        </div>
      </section>

      {piezas.length > 0 && (
        <section className="contenedor pb-24" aria-labelledby="titulo-publicaciones">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="titulo-publicaciones" className="text-seccion">Últimas publicaciones</h2>
            <a className="enlace inline-flex min-h-12 items-center" href={`https://www.instagram.com/${sitio.instagram}/`} rel="noopener">Seguinos en Instagram</a>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {piezas.map((p) => (
              <li key={p.id}>
                <a href={`https://www.instagram.com/${sitio.instagram}/`} rel="noopener" className="relative block aspect-[4/5] overflow-hidden rounded-medio bg-azul-claro">
                  <Image src={p.imagen} alt={p.titulo} fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
