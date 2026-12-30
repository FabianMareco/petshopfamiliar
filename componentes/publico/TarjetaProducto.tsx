import Link from "next/link";
import { kg, pesos } from "@/lib/dominio/formato";
import type { Disponibilidad } from "@/lib/dominio/tipos";
import type { ProductoPublico } from "@/lib/servicios/publico";
import { BotonAgregar } from "./BotonAgregar";
import { FotoProducto } from "./FotoProducto";

export const NOMBRE_DISPONIBILIDAD: Record<Disponibilidad, string> = {
  en_stock: "En stock",
  por_pedido: "Por pedido",
  consultar: "Consultar disponibilidad",
};
export function EstadoStock({ valor }: { valor: Disponibilidad }) {
  const punto = { en_stock: "bg-verde", por_pedido: "bg-naranja", consultar: "bg-borde" }[valor];
  return (
    <span className="inline-flex items-center gap-2 text-chico text-gris">
      <span className={`size-2 rounded-full ${punto}`} aria-hidden="true" />
      {NOMBRE_DISPONIBILIDAD[valor]}
    </span>
  );
}
export function TarjetaProducto({ producto: p }: { producto: ProductoPublico }) {
  return (
    <article className="group relative flex h-full flex-col rounded-grande bg-blanco p-4 sm:p-5">
      <div className="relative mb-4 aspect-square">
        <FotoProducto producto={p} tamano="(min-width: 1024px) 20rem, 50vw" />
      </div>
      {p.marca && p.marca !== p.nombre && <p className="text-chico text-gris">{p.marca}</p>}
      <h3 className="text-medio">
        <Link href={`/productos/${p.slug}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-grande">
          {p.nombre} <span className="whitespace-nowrap">{kg(p.contenidoKg)}</span>
        </Link>
      </h3>
      <div className="mt-1"><EstadoStock valor={p.disponibilidad} /></div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-3 pt-4">
        {p.precio === null ? <p className="font-bold">Consultar precio</p> : <p className="precio text-grande leading-tight">{pesos(p.precio)}</p>}
        <div className="relative z-10"><BotonAgregar producto={p} /></div>
      </div>
    </article>
  );
}
