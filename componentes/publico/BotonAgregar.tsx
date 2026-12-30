"use client";
import { Mas, Menos } from "@/componentes/Iconos";
import { carrito, useCarrito } from "@/lib/cliente/carrito";
import type { ProductoPublico } from "@/lib/servicios/publico";

export function Cantidad({ valor, nombre, cambiar, unidad = "" }: { valor: number; nombre: string; cambiar: (n: number) => void; unidad?: string }) {
  return (
    <div className="inline-flex min-h-12 items-center rounded-full bg-azul-claro text-azul-hondo" role="group" aria-label={`Cantidad de ${nombre}`}>
      <button type="button" className="grid size-12 place-items-center rounded-full" aria-label={valor === 1 ? `Sacar ${nombre}` : "Uno menos"} onClick={() => cambiar(valor - 1)}>
        <Menos className="size-5" />
      </button>
      <span className="numeros min-w-8 text-center font-bold" aria-live="polite">{valor}{unidad}</span>
      <button type="button" className="grid size-12 place-items-center rounded-full" aria-label="Uno más" disabled={valor >= 50} onClick={() => cambiar(valor + 1)}>
        <Mas className="size-5" />
      </button>
    </div>
  );
}
export function BotonAgregar({ producto, porKilo = false, ancho = false }: { producto: ProductoPublico; porKilo?: boolean; ancho?: boolean }) {
  const n = useCarrito().find((l) => l.productoId === producto.id && l.porKilo === porKilo)?.cantidad ?? 0;
  if (n > 0) return <Cantidad valor={n} nombre={producto.nombre} unidad={porKilo ? " kg" : ""} cambiar={(c) => carrito.poner(producto, c, porKilo)} />;
  return (
    <button type="button" className={`boton boton-azul ${ancho ? "w-full" : ""}`} aria-label={`Agregar ${producto.nombre}${porKilo ? " por kilo" : ` de ${producto.contenidoKg} kg`}`} onClick={() => carrito.poner(producto, 1, porKilo)}>
      Agregar
    </button>
  );
}
