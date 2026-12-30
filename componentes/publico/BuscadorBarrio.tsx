"use client";
import { useState } from "react";
import { WhatsApp } from "@/componentes/Iconos";
import { Campo } from "@/componentes/ui/Campo";
import { buscarZona } from "@/lib/dominio/envio";
import { normalizar, pesos } from "@/lib/dominio/formato";
import type { Zona } from "@/lib/dominio/tipos";
import { enlaceWa } from "@/lib/dominio/whatsapp";

export function BuscadorBarrio({ zonas, whatsapp, textoLejos }: { zonas: Zona[]; whatsapp: string; textoLejos: string }) {
  const [barrio, setBarrio] = useState("");
  const limpio = barrio.trim();
  const zona = buscarZona(zonas, limpio);
  const parcial = !zona && limpio.length > 1 && zonas.some((z) => normalizar(z.barrio).startsWith(normalizar(limpio)));
  const consulta = enlaceWa(whatsapp, `Hola, estoy en ${limpio}. ¿Cuánto sale el envío?`);
  return (
    <div className="max-w-texto">
      <Campo etiqueta="¿En qué barrio estás?" list="barrios" autoComplete="address-level3" value={barrio} onChange={(e) => setBarrio(e.target.value)} placeholder="Por ejemplo, San Justo" />
      <datalist id="barrios">{zonas.map((z) => <option key={z.id} value={z.barrio} />)}</datalist>
      <div role="status" className="mt-4 min-h-24">
        {zona?.modo === "sin_cargo" && <p className="font-titulo text-grande font-bold">Llegamos a {zona.barrio} sin cargo.</p>}
        {zona?.modo === "tarifa" && zona.tarifa !== null && <p className="font-titulo text-grande font-bold">El envío a {zona.barrio} sale {pesos(zona.tarifa)}.</p>}
        {limpio.length > 2 && !parcial && (!zona || zona.modo === "cotizar") && (
          <>
            <p className="font-titulo text-grande font-bold">{zona?.nota ?? `¿Estás más lejos? ${textoLejos}`}</p>
            <a className="boton boton-naranja mt-3" href={consulta}><WhatsApp className="size-5" /> Consultar por {zona?.barrio ?? limpio}</a>
          </>
        )}
      </div>
    </div>
  );
}
