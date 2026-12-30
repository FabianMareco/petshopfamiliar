"use client";
import { scroll } from "motion";
import { useEffect, useRef } from "react";
import { Bolsa, transformNivel } from "@/componentes/Bolsa";

const FINAL = 0.12;

/**
 * Vacía la bolsa mientras se recorre `#recorrido`: llena en el titular, casi vacía al llegar a la calculadora,
 * que arranca con ese mismo nivel. Con movimiento reducido se muestra directamente el estado final.
 */
export function BolsaConScroll({ className }: { className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const nivel = caja.current?.querySelector<SVGGElement>("[data-nivel]");
    const recorrido = document.getElementById("recorrido");
    if (!nivel || !recorrido) return;
    nivel.style.transition = "none";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nivel.style.transform = transformNivel(FINAL);
      return;
    }
    return scroll((avance: number) => void (nivel.style.transform = transformNivel(1 - avance * (1 - FINAL))), {
      target: recorrido,
      offset: ["start start", "end end"],
    });
  }, []);
  return (
    <div ref={caja} className={className}>
      <Bolsa nivel={1} etiqueta="Alimento" className="w-full" />
    </div>
  );
}
