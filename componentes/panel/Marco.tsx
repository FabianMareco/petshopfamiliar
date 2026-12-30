"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { accionSalir, ejecutarPanel, subirFotoPanel } from "@/app/panel/acciones";
import { Calendario, Carrito, Casa, Etiqueta, Lapiz, Lista, Menu, Persona, Puntos, Reparto, Tilde } from "@/componentes/Iconos";
import type { Rol } from "@/lib/dominio/tipos";
import { Enlace, ProveedorPanel, useDialogo, usePanel, type Panel } from "./contexto";

const SECCIONES = [
  ["/", "Hoy", Casa],
  ["/pedidos", "Pedidos", Lista],
  ["/reparto", "Reparto", Reparto],
  ["/productos", "Productos", Etiqueta],
  ["/compras", "Compras", Carrito],
  ["/clientes", "Clientes", Persona],
  ["/ferias", "Ferias", Calendario],
  ["/piezas", "Historias", Lapiz],
  ["/numeros", "Números", Menu],
  ["/ajustes", "Ajustes", Puntos],
] as const;

export function useAviso() {
  const [mensaje, setMensaje] = useState("");
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const avisar = useCallback((m: string) => {
    setMensaje(m);
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setMensaje(""), 4000);
  }, []);
  return { mensaje, avisar };
}

export function MarcoReal({ rol, nombre, children }: { rol: Rol; nombre: string; children: ReactNode }) {
  const { mensaje, avisar } = useAviso();
  const panel = useMemo<Panel>(
    () => ({
      base: "/panel", rol, nombre, avisar,
      ejecutar: ejecutarPanel,
      subirFoto: (archivo) => {
        const f = new FormData();
        f.set("archivo", archivo);
        return subirFotoPanel(f);
      },
      urlComprobante: (id) => `/api/comprobantes/${id}`,
      salir: () => void accionSalir(),
    }),
    [rol, nombre, avisar],
  );
  return <ProveedorPanel value={panel}><Marco mensaje={mensaje}>{children}</Marco></ProveedorPanel>;
}

export function Marco({ mensaje, children, aviso }: { mensaje: string; children: ReactNode; aviso?: ReactNode }) {
  const { base, rol, salir } = usePanel();
  const ruta = usePathname().slice(base.length) || "/";
  const mas = useDialogo();
  const activa = (r: string) => (r === "/" ? ruta === "/" : ruta.startsWith(r));
  const visibles = rol === "dueno" ? SECCIONES : SECCIONES.filter(([r]) => r === "/reparto");
  const resto = SECCIONES.slice(4);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#contenido" className="boton boton-azul fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Ir al contenido</a>
      <nav aria-label="Panel" className="oscuro hidden bg-tinta p-4 text-blanco lg:block">
        <div className="sticky top-4">
          <p className="mb-6 px-3 pt-2 font-titulo text-medio font-bold">Pet Shop Family</p>
          {visibles.map(([r, n, Icono]) => (
            <Enlace key={r} a={r} aria-current={activa(r) ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-medio px-3 font-bold transition-colors hover:bg-tinta-suave aria-[current]:bg-azul"><Icono className="size-5" />{n}</Enlace>
          ))}
          <div className="mt-6 border-t border-tinta-suave pt-4">
            {rol === "dueno" && <Link href="/" prefetch={false} className="flex min-h-12 items-center px-3 text-niebla hover:text-blanco">Ver la página</Link>}
            <button type="button" onClick={salir} className="flex min-h-12 w-full items-center px-3 text-niebla hover:text-blanco">Salir</button>
          </div>
        </div>
      </nav>
      <div className="min-w-0">
        {aviso}
        <main id="contenido" className="mx-auto w-full max-w-panel px-5 pb-36 pt-6 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
      </div>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:bottom-8">
        {mensaje && <p className="flex animate-entrar items-center gap-2 rounded-full bg-tinta px-5 py-3 font-bold text-blanco"><Tilde className="size-5 text-naranja" />{mensaje}</p>}
      </div>
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linea bg-blanco pb-[env(safe-area-inset-bottom)] lg:hidden">
        {visibles.slice(0, 4).map(([r, n, Icono]) => (
          <Enlace key={r} a={r} aria-current={activa(r) ? "page" : undefined} className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-chico text-gris aria-[current]:font-bold aria-[current]:text-azul"><Icono className="size-6" />{n}</Enlace>
        ))}
        {rol === "dueno" ? (
          <button type="button" onClick={() => mas.current?.showModal()} aria-current={resto.some(([r]) => activa(r)) ? "page" : undefined} className="flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-chico text-gris aria-[current]:font-bold aria-[current]:text-azul"><Menu className="size-6" />Más</button>
        ) : (
          <button type="button" onClick={salir} className="min-h-16 flex-1 text-chico text-gris">Salir</button>
        )}
      </nav>
      <dialog ref={mas} aria-label="Más secciones" onClick={() => mas.current?.close()} className="mb-0 mt-auto w-full max-w-none rounded-t-grande bg-blanco p-5 pb-8 text-tinta">
        <div className="grid grid-cols-2 gap-2">
          {resto.map(([r, n, Icono]) => <Enlace key={r} a={r} className="flex min-h-14 items-center gap-3 rounded-medio bg-nube px-4 font-bold"><Icono className="size-5 text-azul" />{n}</Enlace>)}
        </div>
        <div className="mt-4 flex justify-between"><Link href="/" prefetch={false} className="enlace flex min-h-12 items-center">Ver la página</Link><button type="button" className="enlace min-h-12" onClick={salir}>Salir</button></div>
        <button type="button" className="boton boton-suave mt-3 w-full">Cerrar</button>
      </dialog>
    </div>
  );
}
