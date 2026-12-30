import type { ReactNode } from "react";
import { BarraPedido } from "@/componentes/publico/BarraPedido";
import { Cabecera } from "@/componentes/publico/Cabecera";
import { Pie } from "@/componentes/publico/Pie";
import { sitioPublico } from "@/lib/servidor/publico";

export default async function LayoutPublico({ children }: { children: ReactNode }) {
  const sitio = await sitioPublico();
  return (
    <>
      <a href="#contenido" className="boton boton-azul sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">
        Ir al contenido
      </a>
      <Cabecera logo={sitio.logo} />
      <main id="contenido">{children}</main>
      <Pie sitio={sitio} />
      <BarraPedido />
    </>
  );
}
