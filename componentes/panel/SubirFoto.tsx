"use client";
import { achicarFoto } from "@/lib/cliente/fotos";
import { Subir } from "@/componentes/Iconos";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { Falla, usePanel } from "./contexto";

export function SubirFoto({ etiqueta, valor, cambiar, ayuda }: { etiqueta: string; valor: string | null; cambiar: (url: string | null) => void; ayuda?: string }) {
  const { subirFoto } = usePanel();
  const { enviar, enviando, error } = useEnvio<string>();
  return (
    <div>
      <p className="mb-1.5 font-bold">{etiqueta}</p>
      <div className="flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- en /demo es una imagen en memoria */}
        {valor && <img src={valor} alt="" className="size-20 rounded-medio bg-nube object-contain" />}
        <label className={`boton boton-suave ${enviando ? "pointer-events-none opacity-55" : ""}`}>
          <Subir className="size-5" />{enviando ? "Subiendo…" : valor ? "Cambiar" : "Subir foto"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={etiqueta} disabled={enviando} onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) enviar(async () => subirFoto(await achicarFoto(f, 1600)), cambiar);
          }} />
        </label>
        {valor && <button type="button" className="enlace min-h-12" onClick={() => cambiar(null)}>Quitar</button>}
      </div>
      {ayuda && <p className="mt-1.5 text-chico text-gris">{ayuda}</p>}
      <Falla error={error} />
    </div>
  );
}
