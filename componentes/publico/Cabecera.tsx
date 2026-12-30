"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Carrito, Cerrar, Menu, Persona } from "@/componentes/Iconos";
import { resumen, useCarrito } from "@/lib/cliente/carrito";

const ENLACES = [
  ["/productos", "Productos"],
  ["/envios", "Envíos"],
  ["/ferias", "Ferias"],
  ["/nosotros", "Quiénes somos"],
] as const;

export function Cabecera({ logo }: { logo: string | null }) {
  const ruta = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const { unidades } = resumen(useCarrito());
  return (
    <header className="sticky top-0 z-30 border-b border-linea bg-nube">
      <div className="contenedor flex min-h-16 items-center justify-between gap-4">
        <Link href="/" className="font-titulo text-medio font-bold tracking-tight" aria-label="Pet Shop Family, inicio">
          {logo ? <Image src={logo} alt="Pet Shop Family" width={160} height={48} className="h-11 w-auto" /> : "Pet Shop Family"}
        </Link>
        <nav aria-label="Principal" className="hidden gap-1 md:flex">
          {ENLACES.map(([href, nombre]) => (
            <Link key={href} href={href} aria-current={ruta.startsWith(href) ? "page" : undefined} className="rounded-full px-4 py-2.5 font-bold transition-colors duration-150 hover:bg-azul-claro aria-[current=page]:bg-tinta aria-[current=page]:text-blanco">
              {nombre}
            </Link>
          ))}
        </nav>
        <div className="flex items-center">
          <Link href="/mis-pedidos" prefetch={false} className="grid size-12 place-items-center rounded-full hover:bg-azul-claro" aria-label="Mis pedidos">
            <Persona />
          </Link>
          <Link href="/carrito" className="relative grid size-12 place-items-center rounded-full hover:bg-azul-claro" aria-label={unidades ? `Carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}` : "Carrito"}>
            <Carrito />
            {unidades > 0 && (
              <span className="numeros absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-naranja px-1 text-chico font-bold leading-none" aria-hidden="true">
                {unidades}
              </span>
            )}
          </Link>
          <button type="button" className="-mr-3 grid size-12 place-items-center rounded-full md:hidden" aria-label="Abrir menú" onClick={() => menu.current?.showModal()}>
            <Menu />
          </button>
        </div>
      </div>
      <dialog ref={menu} aria-label="Menú" className="oscuro m-0 h-dvh max-h-none w-full max-w-none bg-tinta text-blanco" onClick={(e) => (e.target as HTMLElement).closest("a") && menu.current?.close()}>
        <div className="contenedor flex min-h-16 items-center justify-between">
          <span className="font-titulo text-medio font-bold">Pet Shop Family</span>
          <button type="button" className="-mr-3 grid size-12 place-items-center" aria-label="Cerrar menú" onClick={() => menu.current?.close()}>
            <Cerrar />
          </button>
        </div>
        <nav aria-label="Menú" className="contenedor flex flex-col gap-1 pt-8 font-titulo text-seccion font-bold">
          {[...ENLACES, ["/mis-pedidos", "Mis pedidos"] as const].map(([href, nombre]) => (
            <Link key={href} href={href} prefetch={false} className="py-2">{nombre}</Link>
          ))}
        </nav>
      </dialog>
    </header>
  );
}
