"use client";
import { Alerta } from "@/componentes/Iconos";
import { Enlace, Falla, useAccion } from "./contexto";

export const NORMA_SENASA = "https://servicios.infoleg.gob.ar/infolegInternet/anexos/405000-409999/406812/norma.htm";

/** Texto de la sección 3 del plan. Cerrarlo no enciende nada. */
export function AvisoKilo({ minimizable = false, conBoton = true }: { minimizable?: boolean; conBoton?: boolean }) {
  const { hacer, enviando, error } = useAccion();
  return (
    <section aria-labelledby="aviso-kilo" className="rounded-grande bg-naranja-claro p-5 sm:p-6">
      <h2 id="aviso-kilo" className="flex items-start gap-2 text-medio"><Alerta className="mt-0.5 size-6 shrink-0" /> Venta por kilo: hace falta un permiso</h2>
      <div className="mt-2 max-w-texto space-y-2">
        <p>SENASA no permite abrir una bolsa y venderla por kilo en un comercio, salvo que lo haya autorizado. Hacerlo sin permiso es una infracción muy grave.</p>
        <p>Por eso la página muestra solo bolsas cerradas.</p>
        <p><strong>¿Ya tienen el permiso?</strong> Carguen el número y la venta por kilo aparece en la página.</p>
        <p><strong>¿No lo tienen?</strong> Consulten a SENASA cómo pedirlo. Mientras tanto, pueden ofrecer bolsas chicas cerradas de fábrica.</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {conBoton && <Enlace a="/ajustes#kilo" className="boton boton-azul">Cargar permiso</Enlace>}
        <a href={NORMA_SENASA} target="_blank" rel="noopener noreferrer" className="enlace flex min-h-12 items-center">Leer la norma</a>
        {minimizable && <button type="button" className="enlace min-h-12" disabled={enviando} onClick={() => hacer("minimizarAvisoKilo", {})}>Ocultar por 30 días</button>}
      </div>
      <Falla error={error} />
    </section>
  );
}
