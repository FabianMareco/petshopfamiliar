import Link from "next/link";
import { WhatsApp } from "@/componentes/Iconos";
import { Bolsa } from "@/componentes/Bolsa";
import { enlaceWa } from "@/lib/dominio/whatsapp";

export function NoEncontrada({ whatsapp }: { whatsapp: string }) {
  return (
    <div className="contenedor grid items-center gap-10 py-14 sm:grid-cols-[1fr_auto] sm:py-24">
      <div>
        <h1 className="text-seccion">Esta bolsa está vacía</h1>
        <p className="mt-4 max-w-texto text-medio">La página no existe o cambió de lugar. Si buscabas un producto, puede que ya no lo tengamos: probá con el buscador o preguntanos.</p>
        <form action="/productos" className="mt-6 flex max-w-texto gap-2">
          <input type="search" name="buscar" aria-label="Buscar productos" placeholder="Marca o producto" className="campo" />
          <button className="boton boton-azul">Buscar</button>
        </form>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/productos" className="boton boton-suave">Ver productos</Link>
          <a href={enlaceWa(whatsapp, "Hola, estoy buscando un producto y no lo encuentro en la página.")} className="boton boton-suave"><WhatsApp className="size-5" /> Preguntar</a>
        </div>
      </div>
      <div className="mx-auto w-40 sm:w-60" aria-hidden="true"><Bolsa nivel={0.04} tono="azul" contenido="alimento" /></div>
    </div>
  );
}
