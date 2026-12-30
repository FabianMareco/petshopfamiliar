"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flecha } from "@/componentes/Iconos";
import { resumen, useCarrito } from "@/lib/cliente/carrito";
import { pesos } from "@/lib/dominio/formato";

export function BarraPedido() {
  const ruta = usePathname();
  const { unidades, total, aConsultar } = resumen(useCarrito());
  if (unidades === 0 || /^\/(carrito|finalizar|mis-pedidos)/.test(ruta)) return null;
  return (
    <>
      <div className="h-20 bg-tinta md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 animate-entrar border-t border-linea bg-nube p-3 md:hidden">
        <Link href="/carrito" className="boton boton-azul w-full justify-between">
          <span>Ver mi pedido ({unidades})</span>
          <span className="precio flex items-center gap-2">
            {total > 0 ? `${pesos(total)}${aConsultar ? " + a consultar" : ""}` : "A consultar"}
            <Flecha className="size-5" />
          </span>
        </Link>
      </div>
    </>
  );
}
