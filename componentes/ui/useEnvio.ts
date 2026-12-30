"use client";
import { useState, useTransition } from "react";
import type { Resultado } from "@/lib/servidor/pedido";

/** Estado de un formulario que llama a una acción del servidor. */
export function useEnvio<T>() {
  const [enviando, empezar] = useTransition();
  const [error, setError] = useState<{ mensaje: string; codigo: string; campos: Record<string, string> } | null>(null);
  function enviar(accion: () => Promise<Resultado<T>>, alTerminar: (datos: T) => void | Promise<void>) {
    setError(null);
    empezar(async () => {
      try {
        const r = await accion();
        if (r.ok) await alTerminar(r.datos);
        else setError({ mensaje: r.error, codigo: r.codigo, campos: r.campos ?? {} });
      } catch {
        setError({ mensaje: "No pudimos conectarnos. Fijate si tenés internet y probá de nuevo.", codigo: "red", campos: {} });
      }
    });
  }
  return { enviando, error, campos: error?.campos ?? {}, enviar, setError };
}
