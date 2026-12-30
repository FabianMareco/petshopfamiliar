"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Flecha, WhatsApp } from "@/componentes/Iconos";
import { carrito, resumen, useCarrito, type LineaCarrito } from "@/lib/cliente/carrito";
import { kg, pesos } from "@/lib/dominio/formato";
import { enlaceWa, mensajeCarrito } from "@/lib/dominio/whatsapp";
import type { ProductoPublico } from "@/lib/servicios/publico";
import { Cantidad } from "./BotonAgregar";
import { FotoProducto } from "./FotoProducto";

/** Trae los precios vigentes: el carrito pudo quedar guardado hace semanas. */
export function useCarritoAlDia(): { cargando: boolean; cambio: boolean } {
  const codigo = useSearchParams().get("c");
  const [estado, setEstado] = useState({ cargando: true, cambio: false });
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current) return;
    hecho.current = true;
    fetch("/api/catalogo")
      .then((r) => (r.ok ? (r.json() as Promise<ProductoPublico[]>) : Promise.reject(new Error("catálogo"))))
      .then((productos) => {
        if (codigo) {
          carrito.desdeEnlace(codigo, productos);
          window.history.replaceState(null, "", window.location.pathname);
        }
        setEstado({ cargando: false, cambio: carrito.actualizar(productos) });
      })
      .catch(() => setEstado({ cargando: false, cambio: false }));
  }, [codigo]);
  return estado;
}
export function nombreLinea(l: Pick<LineaCarrito, "nombre" | "contenidoKg" | "porKilo">) {
  return l.porKilo ? `${l.nombre}, por kilo` : `${l.nombre} ${kg(l.contenidoKg)}`;
}

export function VistaCarrito({ whatsapp, minimo, avisoPrecios }: { whatsapp: string; minimo: number | null; avisoPrecios: string }) {
  const lineas = useCarrito();
  const { cargando, cambio } = useCarritoAlDia();
  const { total, aConsultar } = resumen(lineas);
  const falta = minimo !== null && !aConsultar && total < minimo ? minimo - total : 0;

  if (lineas.length === 0) {
    return cargando ? <p className="mt-6 text-gris">Buscando tu pedido…</p> : (
      <div className="mt-6 max-w-texto">
        <p className="text-medio">Todavía no agregaste nada.</p>
        <Link href="/productos" className="boton boton-azul mt-6">Ver productos <Flecha className="size-5" /></Link>
      </div>
    );
  }
  return (
    <div className="mt-8 grid items-start gap-10 lg:grid-cols-[3fr_2fr] lg:gap-16">
      <div>
        {cambio && <p role="status" className="mb-4 rounded-medio bg-naranja-claro p-4">Actualizamos tu pedido: cambió un precio o un producto dejó de venderse.</p>}
        <ul className="divide-y divide-linea border-y border-linea">
          {lineas.map((l) => (
            <li key={`${l.productoId}${l.porKilo}`} className="flex gap-4 py-5">
              <Link href={`/productos/${l.slug}`} className="relative size-20 shrink-0 rounded-medio bg-blanco sm:size-24" tabIndex={-1} aria-hidden="true">
                <FotoProducto producto={l} tamano="6rem" className="p-2" />
              </Link>
              <div className="min-w-0 flex-1">
                <h2 className="text-medio"><Link href={`/productos/${l.slug}`}>{nombreLinea(l)}</Link></h2>
                <p className="numeros text-gris">{l.precio === null ? "Consultar precio" : `${pesos(l.precio)} ${l.porKilo ? "el kilo" : "cada una"}`}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <Cantidad valor={l.cantidad} nombre={l.nombre} unidad={l.porKilo ? " kg" : ""} cambiar={(n) => carrito.cambiar(l.productoId, l.porKilo, n)} />
                  {l.precio !== null && <p className="precio text-medio">{pesos(l.precio * l.cantidad)}</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="rounded-grande bg-blanco p-6 lg:sticky lg:top-24" aria-label="Resumen">
        <div className="flex items-baseline justify-between gap-4"><span>Productos</span><span className="precio text-grande">{total > 0 ? pesos(total) : "A consultar"}</span></div>
        {aConsultar && <p className="mt-2 text-chico text-gris">Hay productos con precio a consultar. Te pasamos el total antes de que pagues.</p>}
        <p className="mt-2 text-chico text-gris">El envío se calcula con tu barrio, en el paso siguiente. {avisoPrecios}</p>
        {falta > 0 && <p className="mt-4 rounded-medio bg-naranja-claro p-3">Te faltan {pesos(falta)} para llegar al mínimo de compra.</p>}
        {falta > 0 ? <button className="boton boton-azul mt-5 w-full" disabled>Continuar</button> : <Link href="/finalizar" prefetch={false} className="boton boton-azul mt-5 w-full">Continuar <Flecha className="size-5" /></Link>}
        <a className="boton boton-borde mt-3 w-full" href={enlaceWa(whatsapp, mensajeCarrito(lineas))}><WhatsApp className="size-5" /> Pedir por WhatsApp</a>
      </aside>
    </div>
  );
}
