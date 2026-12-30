import type { ReactNode } from "react";
import type { SitioPublico } from "@/lib/servicios/publico";
import { telefonoLegible } from "@/lib/dominio/whatsapp";

export function Legal({ titulo, bajada, children }: { titulo: string; bajada: string; children: ReactNode }) {
  return (
    <div className="contenedor pb-24 pt-10 sm:pt-16">
      <h1 className="text-seccion">{titulo}</h1>
      <p className="mt-4 max-w-texto text-medio">{bajada}</p>
      <div className="mt-10 max-w-texto space-y-9">{children}</div>
    </div>
  );
}
export function Apartado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section><h2 className="text-grande">{titulo}</h2><div className="mt-2 space-y-3">{children}</div></section>;
}
/** Solo lo que está cargado: un dato que falta no deja un renglón vacío. */
export function DatosVendedor({ sitio: { vendedor: v, whatsapp } }: { sitio: SitioPublico }) {
  const filas = [
    ["Nombre", v.razonSocial ?? "Pet Shop Family"], ["CUIT", v.cuit], ["Domicilio", v.direccion ?? "Lomas del Mirador, La Matanza, Buenos Aires"],
    ["Correo", v.correo], ["WhatsApp", telefonoLegible(whatsapp)],
  ].filter(([, d]) => d);
  return (
    <>
      <dl className="space-y-1">{filas.map(([n, d]) => <div key={n} className="flex flex-wrap gap-x-2"><dt className="font-bold">{n}:</dt><dd>{d}</dd></div>)}</dl>
      {!v.cuit && <p>Si necesitás los datos fiscales, pedilos por WhatsApp.</p>}
    </>
  );
}
