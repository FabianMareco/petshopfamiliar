import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogoConFiltros } from "@/componentes/publico/Catalogo";
import { TarjetaProducto } from "@/componentes/publico/TarjetaProducto";
import { fechaCorta } from "@/lib/dominio/formato";
import { catalogoPublico, sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = {
  title: "Productos y precios",
  description: "Precios de alimento para perros y gatos y piedras sanitarias. Pedigree, Dog Chow, Cat Chow, Whiskas, Excellent y más, con envío en La Matanza.",
  alternates: { canonical: "/productos" },
};

export default async function PaginaProductos() {
  const [{ productos, preciosAl }, sitio] = await Promise.all([catalogoPublico(), sitioPublico()]);
  return (
    <>
      <header className="contenedor pb-8 pt-10 sm:pt-16">
        <h1 className="text-seccion">Productos</h1>
        <p className="mt-3 max-w-texto text-gris">
          {preciosAl && `Precios actualizados el ${fechaCorta(preciosAl)}. `}
          {sitio.textos.avisoPrecios} Precio final, en pesos.
        </p>
      </header>
      <Suspense
        fallback={
          <ul className="contenedor grid grid-cols-1 gap-3 pb-24 min-[26rem]:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {productos.map((p) => <li key={p.id}><TarjetaProducto producto={p} /></li>)}
          </ul>
        }
      >
        <CatalogoConFiltros productos={productos} whatsapp={sitio.whatsapp} />
      </Suspense>
    </>
  );
}
