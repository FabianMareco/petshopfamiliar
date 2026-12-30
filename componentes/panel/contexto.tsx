"use client";
import Link from "next/link";
import { createContext, useContext, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";
import { useEnvio } from "@/componentes/ui/useEnvio";
import type { Rol } from "@/lib/dominio/tipos";
import type { EntradaDe, NombreAccion, SalidaDe } from "@/lib/panel/acciones";
import type { Resultado } from "@/lib/servicios/resolver";

export interface Panel {
  /** "/panel" o "/demo". Las mismas pantallas sirven para los dos. */
  base: string;
  rol: Rol;
  nombre: string;
  ejecutar: (nombre: NombreAccion, entrada: unknown) => Promise<Resultado<unknown>>;
  subirFoto: (archivo: File) => Promise<Resultado<string>>;
  urlComprobante: (id: string) => string;
  salir: () => void;
  avisar: (mensaje: string) => void;
}
const Contexto = createContext<Panel | null>(null);
export const ProveedorPanel = Contexto.Provider;
export function usePanel(): Panel {
  const p = useContext(Contexto);
  if (!p) throw new Error("Falta el proveedor del panel");
  return p;
}

/** Llama a una acción del panel con los tipos de esa acción. */
export function useAccion() {
  const { ejecutar, avisar } = usePanel();
  const { enviar, ...estado } = useEnvio<unknown>();
  function hacer<N extends NombreAccion>(nombre: N, entrada: EntradaDe<N>, despues?: string | ((r: SalidaDe<N>) => void)) {
    enviar(
      () => ejecutar(nombre, entrada),
      (r) => {
        if (typeof despues === "string") avisar(despues);
        else despues?.(r as SalidaDe<N>);
      },
    );
  }
  return { ...estado, hacer };
}

export function Enlace({ a, ...p }: { a: string } & Omit<ComponentProps<typeof Link>, "href">) {
  const { base } = usePanel();
  return <Link href={`${base}${a === "/" ? "" : a}`} prefetch={false} {...p} />;
}
export function Falla({ error }: { error: { mensaje: string } | null }) {
  return error ? <p role="alert" className="rounded-medio bg-rojo-claro p-3 font-bold text-rojo">{error.mensaje}</p> : null;
}
export function Cabeza({ titulo, bajada, volver, children }: { titulo: ReactNode; bajada?: ReactNode; volver?: [ruta: string, nombre: string]; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {volver && <Enlace a={volver[0]} className="enlace inline-flex min-h-12 items-center">{volver[1]}</Enlace>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-seccion">{titulo}</h1>{bajada && <p className="mt-2 text-gris">{bajada}</p>}</div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}
export function Grupo({ titulo, id, children, bajada }: { titulo: string; id?: string; children: ReactNode; bajada?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-linea py-7">
      <h2 className="text-grande">{titulo}</h2>
      {bajada && <p className="mt-1 max-w-texto text-gris">{bajada}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
export function Dialogo({ referencia, titulo, children }: { referencia: RefObject<HTMLDialogElement | null>; titulo: string; children: ReactNode }) {
  return (
    <dialog ref={referencia} aria-label={titulo} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-hoja overflow-y-auto rounded-grande bg-blanco p-6 text-tinta">
      <h2 className="mb-4 text-grande">{titulo}</h2>
      {children}
    </dialog>
  );
}
export const useDialogo = () => useRef<HTMLDialogElement>(null);
export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-grande bg-blanco p-6 text-medio">{children}</p>;
}
