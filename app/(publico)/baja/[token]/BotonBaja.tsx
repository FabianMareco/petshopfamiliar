"use client";
import { useState } from "react";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { accionBaja } from "../../acciones";

export function BotonBaja({ token }: { token: string }) {
  const [listo, setListo] = useState<boolean | null>(null);
  const { enviando, error, enviar } = useEnvio<boolean>();
  if (listo) return <p role="status" className="text-medio font-bold">Listo, no te escribimos más.</p>;
  return (
    <>
      <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => enviar(() => accionBaja(token), setListo)}>Darme de baja</button>
      {(error || listo === false) && <p role="alert" className="mt-3 font-bold text-rojo">{error?.mensaje ?? "Este enlace no es válido. Escribinos por WhatsApp y lo hacemos nosotros."}</p>}
    </>
  );
}
