"use client";
import { useState } from "react";
import { accionAviso } from "@/app/(publico)/acciones";
import { Bolsa } from "@/componentes/Bolsa";
import { Campo, Casilla, leerDecimal } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { duracionDias } from "@/lib/dominio/calculos";
import { capitalizar, fechaLarga, fechaLocal, kg } from "@/lib/dominio/formato";

const TAMANOS = [7.5, 10, 15, 20];

export function Calculadora({ kilosIniciales = 15, producto }: { kilosIniciales?: number; producto?: { id: string; nombre: string } }) {
  const [kilos, setKilos] = useState(String(kilosIniciales).replace(".", ","));
  const [gramos, setGramos] = useState("");
  const [avisar, setAvisar] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  const { enviando, campos, error, enviar } = useEnvio<{ avisarEl: string }>();
  const k = leerDecimal(kilos) ?? 0;
  const g = leerDecimal(gramos) ?? 0;
  const dias = k <= 100 && g >= 5 ? duracionDias(k, g) : 0;

  return (
    <section id="calculadora" className="oscuro bg-tinta text-blanco" aria-labelledby="titulo-calculadora">
      <div className="contenedor bloque grid items-center gap-10 md:grid-cols-[2fr_3fr] md:gap-16">
        <div className="order-2 md:order-1">
          {/* Dos meses de comida llenan la bolsa. Sin datos, sigue el scroll (ver BolsaConScroll). */}
          <Bolsa nivel={dias ? Math.min(1, Math.max(0.08, dias / 60)) : 0.12} etiqueta={k > 0 ? kg(k) : ""} className="mx-auto w-44 sm:w-60 md:w-full md:max-w-sm" />
        </div>
        <div className="order-1 md:order-2">
          <h2 id="titulo-calculadora" className="text-seccion">¿Cuánto te dura la bolsa?</h2>
          <p className="mt-3 max-w-texto text-niebla">Poné los kilos y los gramos por día que indica tu envase.</p>
          <div className="mt-7 grid max-w-texto gap-5 sm:grid-cols-2">
            <div>
              <Campo etiqueta="Kilos de la bolsa" inputMode="decimal" value={kilos} onChange={(e) => setKilos(e.target.value)} />
              <div className="mt-2 flex flex-wrap gap-2">
                {TAMANOS.map((t) => (
                  <button key={t} type="button" className="min-h-11 rounded-full px-3 font-bold text-niebla underline underline-offset-4 aria-pressed:bg-tinta-suave aria-pressed:text-blanco aria-pressed:no-underline" aria-pressed={k === t} onClick={() => setKilos(String(t).replace(".", ","))}>{kg(t)}</button>
                ))}
              </div>
            </div>
            <Campo etiqueta="Gramos por día" inputMode="numeric" value={gramos} onChange={(e) => setGramos(e.target.value)} ayuda="Si tenés más de un animal, sumá los de todos." />
          </div>
          <p className="mt-8 font-titulo text-seccion font-bold" role="status">
            {dias > 0 ? <>Te dura unos <span className="numeros text-naranja">{dias} {dias === 1 ? "día" : "días"}</span></> : <span className="text-niebla">Te dura unos… días</span>}
          </p>
          {dias > 0 && !avisar && !listo && (
            <button type="button" className="boton boton-naranja mt-5" onClick={() => setAvisar(true)}>Avisame antes de que se termine</button>
          )}
          {avisar && !listo && (
            <form
              className="mt-6 grid max-w-texto animate-entrar gap-4 rounded-grande bg-blanco p-5 text-tinta sm:p-7" noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                enviar(
                  () => accionAviso({ nombre: f.get("nombre"), telefono: f.get("telefono"), productoId: producto?.id ?? null, descripcion: producto?.nombre ?? f.get("descripcion"), contenidoKg: k, gramosPorDia: g, fechaCompra: f.get("fechaCompra"), acepta: f.get("acepta") === "on" }),
                  (r) => setListo(r.avisarEl),
                );
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Tu nombre" name="nombre" autoComplete="given-name" error={campos.nombre} />
                <Campo etiqueta="Tu WhatsApp" name="telefono" type="tel" autoComplete="tel" placeholder="11 5555 5555" error={campos.telefono} />
                {!producto && <Campo etiqueta="Qué alimento compraste" name="descripcion" error={campos.descripcion} />}
                <Campo etiqueta="Cuándo abriste la bolsa" name="fechaCompra" type="date" defaultValue={fechaLocal(new Date())} max={fechaLocal(new Date())} error={campos.fechaCompra} />
              </div>
              <Casilla name="acepta" error={campos.acepta}>Quiero que me escriban por WhatsApp cuando se esté por terminar. Puedo pedir la baja cuando quiera.</Casilla>
              {error && !Object.keys(campos).length && <p role="alert" className="font-bold text-rojo">{error.mensaje}</p>}
              <button className="boton boton-azul justify-self-start" disabled={enviando}>{enviando ? "Guardando…" : "Avisame"}</button>
            </form>
          )}
          {listo && <p className="mt-5 max-w-texto animate-entrar rounded-medio bg-tinta-suave p-4" role="status">Listo. {capitalizar(fechaLarga(listo))} te escribimos para ver si te llevamos otra.</p>}
        </div>
      </div>
    </section>
  );
}
