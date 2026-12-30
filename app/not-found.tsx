import type { Metadata } from "next";
import { Cabecera } from "@/componentes/publico/Cabecera";
import { NoEncontrada } from "@/componentes/publico/NoEncontrada";
import { Pie } from "@/componentes/publico/Pie";
import { sitioPublico } from "@/lib/servidor/publico";

export const metadata: Metadata = { title: "No encontramos esa página" };

export default async function NoExiste() {
  const sitio = await sitioPublico();
  return (
    <>
      <Cabecera logo={sitio.logo} />
      <main id="contenido"><NoEncontrada whatsapp={sitio.whatsapp} /></main>
      <Pie sitio={sitio} />
    </>
  );
}
