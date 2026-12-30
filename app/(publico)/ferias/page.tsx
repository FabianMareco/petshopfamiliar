import type { Metadata } from "next";
import { WhatsApp } from "@/componentes/Iconos";
import { DatosFeria } from "@/componentes/publico/ProximaFeria";
import { capitalizar, fechaLarga } from "@/lib/dominio/formato";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import { feriasPublicas, sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Ferias", description: "Dónde y cuándo encontrarnos en las ferias de La Matanza.", alternates: { canonical: "/ferias" } };

export default async function PaginaFerias() {
  const [{ proxima, todas }, sitio] = await Promise.all([feriasPublicas(), sitioPublico()]);
  const resto = todas.slice(1);
  return (
    <div className="contenedor pb-24 pt-10 sm:pt-16">
      <h1 className="text-titular">Ferias</h1>
      <div className="mt-8 rounded-grande bg-naranja p-6 sm:p-12">
        {proxima ? <><p className="mb-4 font-bold">La próxima</p><DatosFeria feria={proxima} />{proxima.semanal && <p className="mt-1">Estamos todas las semanas.</p>}</> : <p className="text-grande font-bold">Los fines de semana solemos estar en ferias de la zona. Preguntanos dónde nos encontrás.</p>}
        <a href={enlaceWa(sitio.whatsapp, "Hola, ¿en qué feria los encuentro este fin de semana?")} className="boton mt-7 bg-tinta text-blanco"><WhatsApp className="size-5" /> Confirmar por WhatsApp</a>
      </div>
      {resto.length > 0 && (
        <ul className="mt-10 max-w-panel divide-y divide-linea">
          {resto.map((f) => <li key={f.lugar + f.fecha} className="py-5"><p className="font-titulo text-grande font-bold">{capitalizar(fechaLarga(f.fecha))}</p><p>De {f.desde} a {f.hasta} h, en {f.lugar}{f.direccion ? `, ${f.direccion}` : ""}. {f.nota}</p></li>)}
        </ul>
      )}
      <p className="mt-10 max-w-texto text-medio">{sitio.textos.feriasDomingo}</p>
    </div>
  );
}
