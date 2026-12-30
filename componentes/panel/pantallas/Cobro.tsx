"use client";
import { useState } from "react";
import { Campo, leerMonto } from "@/componentes/ui/Campo";
import { pesos } from "@/lib/dominio/formato";
import type { MedioId } from "@/lib/dominio/tipos";
import { Dialogo, Falla, useAccion, useDialogo } from "../contexto";

/** «Entregado»: si ya está pago es un toque; si no, anota cuánto y cómo se cobró. */
export function BotonEntregado({ id, aCobrar, className = "boton boton-azul" }: { id: string; aCobrar: number | null; className?: string }) {
  const { hacer, enviando, error } = useAccion();
  const dialogo = useDialogo();
  const [medio, setMedio] = useState<MedioId>("efectivo");
  const [monto, setMonto] = useState(aCobrar === null ? "" : String(aCobrar));
  if (aCobrar === null) {
    return (
      <>
        <button type="button" className={className} disabled={enviando} onClick={() => hacer("entregarPedido", { id, cobro: null }, "Entregado")}>Entregado</button>
        <Falla error={error} />
      </>
    );
  }
  const valor = leerMonto(monto);
  return (
    <>
      <button type="button" className={className} onClick={() => dialogo.current?.showModal()}>Entregado</button>
      <Dialogo referencia={dialogo} titulo="¿Cuánto te pagaron?">
        <Campo etiqueta="Monto" inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} ayuda={`El total es ${pesos(aCobrar)}`} />
        <div className="my-4 grid grid-cols-2 gap-2">
          {(["efectivo", "transferencia"] as const).map((m) => <label key={m} className="chip min-h-12 justify-center"><input type="radio" className="sr-only" name={`medio-${id}`} checked={medio === m} onChange={() => setMedio(m)} />{m === "efectivo" ? "Efectivo" : "Transferencia"}</label>)}
        </div>
        <Falla error={error} />
        <div className="mt-4 flex gap-2">
          <button type="button" className="boton boton-azul flex-1" disabled={enviando || valor === null} onClick={() => valor !== null && hacer("entregarPedido", { id, cobro: { medio, monto: valor } }, "Entregado y cobrado")}>Guardar</button>
          <button type="button" className="boton boton-suave" onClick={() => dialogo.current?.close()}>Volver</button>
        </div>
      </Dialogo>
    </>
  );
}
export function BotonNoEntregado({ id }: { id: string }) {
  const { hacer, enviando, error } = useAccion();
  const dialogo = useDialogo();
  return (
    <>
      <button type="button" className="boton boton-suave" onClick={() => dialogo.current?.showModal()}>No se pudo</button>
      <Dialogo referencia={dialogo} titulo="¿Qué pasó?">
        <div className="grid gap-2">
          {["No había nadie", "La dirección estaba mal", "Pidió otro día", "No tenía la plata"].map((m) => <button key={m} type="button" className="boton boton-suave" disabled={enviando} onClick={() => hacer("noEntregado", { id, motivo: m }, "Anotado")}>{m}</button>)}
        </div>
        <Falla error={error} />
        <button type="button" className="enlace mt-4 min-h-12" onClick={() => dialogo.current?.close()}>Volver</button>
      </Dialogo>
    </>
  );
}
