"use client";
import { useState, type ReactNode } from "react";
import { Copiar, Tilde } from "@/componentes/Iconos";

export function BotonCopiar({ texto, children, className = "boton boton-suave" }: { texto: string | (() => string); children: ReactNode; className?: string }) {
  const [estado, setEstado] = useState<"" | "copiado" | "falla">("");
  async function copiar() {
    const valor = typeof texto === "string" ? texto : texto();
    try {
      await navigator.clipboard.writeText(valor);
      setEstado("copiado");
    } catch {
      // Hay navegadores embebidos que no dejan usar el portapapeles: se muestra para copiar a mano.
      setEstado("falla");
      window.prompt("Copiá este texto:", valor);
    }
    setTimeout(() => setEstado(""), 2500);
  }
  return (
    <button type="button" className={className} onClick={copiar}>
      {estado === "copiado" ? <Tilde className="size-5" /> : <Copiar className="size-5" />}
      <span aria-live="polite">{estado === "copiado" ? "Copiado" : children}</span>
    </button>
  );
}
