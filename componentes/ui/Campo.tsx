"use client";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Comun = { etiqueta: string; ayuda?: ReactNode; error?: string; opcional?: boolean };

function Marco({ id, etiqueta, ayuda, error, opcional, children }: Comun & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {etiqueta} {opcional && <span className="font-normal">(opcional)</span>}
      </label>
      {children}
      {ayuda && <p id={`${id}-ayuda`} className="mt-1.5 text-chico opacity-80">{ayuda}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 inline-block rounded-chico bg-rojo-claro px-2.5 py-1 text-chico font-bold text-rojo">{error}</p>}
    </div>
  );
}
function aria(id: string, { ayuda, error }: Comun) {
  return { "aria-invalid": error ? true : undefined, "aria-describedby": [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ") || undefined };
}
export function Campo({ etiqueta, ayuda, error, opcional, className = "", ...p }: Comun & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const c = { etiqueta, ayuda, error, opcional };
  return <Marco id={id} {...c}><input id={id} className={`campo ${className}`} {...aria(id, c)} {...p} /></Marco>;
}
export function AreaTexto({ etiqueta, ayuda, error, opcional, ...p }: Comun & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const c = { etiqueta, ayuda, error, opcional };
  return <Marco id={id} {...c}><textarea id={id} rows={4} className="campo" {...aria(id, c)} {...p} /></Marco>;
}
export function Selector({ etiqueta, ayuda, error, opcional, children, ...p }: Comun & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  const c = { etiqueta, ayuda, error, opcional };
  return <Marco id={id} {...c}><select id={id} className="campo" {...aria(id, c)} {...p}>{children}</select></Marco>;
}
export function Casilla({ children, error, ...p }: { children: ReactNode; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="flex min-h-12 items-start gap-3 py-2">
        <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-azul" {...p} />
        <span>{children}</span>
      </label>
      {error && <p className="inline-block rounded-chico bg-rojo-claro px-2.5 py-1 text-chico font-bold text-rojo">{error}</p>}
    </div>
  );
}
/** Acepta «63.000», «$ 63000» o «63000». Devuelve pesos enteros, o null si está vacío. */
export function leerMonto(v: string): number | null {
  const n = v.replace(/[^\d]/g, "");
  return n ? Number(n) : null;
}
export function leerDecimal(v: string): number | null {
  const n = Number(v.replace(",", ".").trim());
  return v.trim() && Number.isFinite(n) ? n : null;
}
