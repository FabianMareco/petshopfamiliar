import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Gato, Perro } from "@/componentes/Dibujos";
import { WhatsApp } from "@/componentes/Iconos";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import { sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Quiénes somos", description: "Una familia de Lomas del Mirador que vende alimento para perros y gatos.", alternates: { canonical: "/nosotros" } };

export default async function PaginaNosotros() {
  const sitio = await sitioPublico();
  return (
    <div className="contenedor grid items-center gap-10 pb-24 pt-10 sm:pt-16 lg:grid-cols-2 lg:gap-16">
      <div>
        <h1 className="text-titular">Somos una familia</h1>
        <div className="mt-6 max-w-texto space-y-4 text-medio">{sitio.textos.nosotros.split(/\n\s*\n/).map((t) => <p key={t}>{t}</p>)}</div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={enlaceWa(sitio.whatsapp, "Hola, los vi en la página.")} className="boton boton-azul"><WhatsApp className="size-5" /> Escribinos</a>
          <Link href="/ferias" className="boton boton-borde">Encontranos en la feria</Link>
        </div>
      </div>
      <div className="relative aspect-square overflow-hidden rounded-grande bg-azul-claro">
        {sitio.fotoNosotros ? <Image src={sitio.fotoNosotros} alt="Nuestro trabajo en Pet Shop Family" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" preload /> : <div className="flex h-full items-end justify-center px-6"><Perro className="-mb-3 w-1/2" /><Gato className="-mb-5 w-1/2" /></div>}
      </div>
    </div>
  );
}
