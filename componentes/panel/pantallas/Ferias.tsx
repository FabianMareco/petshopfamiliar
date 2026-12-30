"use client";
import { useState } from "react";
import { Mas } from "@/componentes/Iconos";
import { Campo, Casilla } from "@/componentes/ui/Campo";
import { capitalizar, fechaCorta } from "@/lib/dominio/formato";
import type { Feria } from "@/lib/dominio/tipos";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Dialogo, Enlace, Falla, Grupo, useAccion, useDialogo, Vacio } from "../contexto";

function Formulario({ f, hoy, listo }: { f: Feria | null; hoy: string; listo: (v: { clave: string } | null) => void }) {
  const { hacer, enviando, error, campos } = useAccion();
  const [v, setV] = useState({ lugar: f?.lugar ?? "", direccion: f?.direccion ?? "", fecha: f?.fecha ?? "", desde: f?.desde ?? "14:00", hasta: f?.hasta ?? "17:00", nota: f?.nota ?? "", repite: f?.repite ?? null });
  const de = (k: "lugar" | "direccion" | "fecha" | "desde" | "hasta" | "nota") => ({ value: v[k], onChange: (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value }), error: campos[k] });
  return (
    <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); hacer("guardarFeria", { id: f?.id ?? null, ...v, direccion: v.direccion || null, nota: v.nota || null }, ({ id }) => listo({ clave: v.repite && v.fecha < hoy ? "" : `${id}_${v.fecha}` })); }}>
      <Campo etiqueta="Lugar" placeholder="Plaza 98" {...de("lugar")} />
      <Campo etiqueta="Dirección" opcional ayuda="Vacía: la página pide que les escriban antes de ir." {...de("direccion")} />
      <Campo etiqueta="Fecha" type="date" {...de("fecha")} />
      <div className="grid grid-cols-2 gap-3"><Campo etiqueta="Desde" type="time" {...de("desde")} /><Campo etiqueta="Hasta" type="time" {...de("hasta")} /></div>
      <Casilla checked={v.repite === "semanal"} onChange={(e) => setV({ ...v, repite: e.target.checked ? "semanal" : null })}>Se repite todas las semanas</Casilla>
      <Campo etiqueta="Nota" opcional {...de("nota")} />
      {Object.keys(campos).length === 0 && <Falla error={error} />}
      <div className="flex gap-2"><button className="boton boton-azul flex-1" disabled={enviando}>Guardar</button><button type="button" className="boton boton-suave" onClick={() => listo(null)}>Volver</button></div>
    </form>
  );
}
export function Ferias({ datos: d }: { datos: DatosDe<"ferias"> }) {
  const { hacer, enviando, error } = useAccion();
  const dialogo = useDialogo();
  const [edita, setEdita] = useState<{ f: Feria | null; n: number }>({ f: null, n: 0 });
  const [guardada, setGuardada] = useState<string | null>(null);
  const abrir = (f: Feria | null) => { setEdita({ f, n: edita.n + 1 }); setGuardada(null); dialogo.current?.showModal(); };
  const crear = (clave: string) => `/piezas?plantilla=feria${clave ? `&feria=${clave}` : ""}`;
  return (
    <>
      <Cabeza titulo="Ferias"><button type="button" className="boton boton-azul" onClick={() => abrir(null)}><Mas className="size-5" /> Agregar feria</button></Cabeza>
      <Falla error={error} />
      {guardada !== null && <p role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-grande bg-verde-claro p-5"><span className="text-medio font-bold">Guardada. Ya se ve en la página.</span><Enlace a={crear(guardada)} className="boton boton-azul">Crear la historia</Enlace></p>}
      {d.agenda.length === 0 ? <Vacio>No hay ferias en las próximas cinco semanas.</Vacio> : (
        <ul className="divide-y divide-linea rounded-grande bg-blanco px-5">
          {d.agenda.map((a) => (
            <li key={`${a.id}${a.fecha}`} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className={a.suspendida ? "text-gris" : ""}><h2 className={`text-medio ${a.suspendida ? "line-through" : ""}`}>{capitalizar(a.titulo)}</h2><p>{a.lugar}, de {a.desde} a {a.hasta} h{a.suspendida && ". Suspendida"}</p></div>
              <div className="flex flex-wrap gap-2">
                {!a.suspendida && <Enlace a={crear(`${a.id}_${a.fecha}`)} className="boton boton-suave">Hacer historia</Enlace>}
                <button type="button" className={`boton ${a.suspendida ? "boton-azul" : "boton-rojo"}`} disabled={enviando} aria-label={`${a.suspendida ? "Volver a poner" : "Suspender"} la del ${a.titulo}`} onClick={() => hacer("suspenderFeria", { id: a.id, fecha: a.fecha, suspender: !a.suspendida }, a.suspendida ? "Vuelve a verse en la página" : "Suspendida en la página")}>{a.suspendida ? "Volver a poner" : "Suspender"}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8">
        <Grupo titulo="Ferias cargadas">
          <ul className="divide-y divide-linea">
            {d.ferias.map((f) => <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><strong>{f.lugar}</strong> <span className="text-gris">{f.repite ? "todas las semanas" : fechaCorta(f.fecha)}{!f.direccion && ", sin dirección"}</span></span><span className="flex gap-4"><button type="button" className="enlace min-h-12" aria-label={`Editar ${f.lugar}`} onClick={() => abrir(f)}>Editar</button><button type="button" className="enlace min-h-12 text-rojo" disabled={enviando} aria-label={`Borrar ${f.lugar}`} onClick={() => window.confirm(`¿Borrar ${f.lugar}${f.repite ? " y todas sus fechas" : ""}?`) && hacer("borrarFeria", { id: f.id }, "Feria borrada")}>Borrar</button></span></li>)}
          </ul>
        </Grupo>
      </div>
      <Dialogo referencia={dialogo} titulo={edita.f ? "Editar feria" : "Agregar feria"}><Formulario key={edita.n} f={edita.f} hoy={d.hoy} listo={(v) => { dialogo.current?.close(); if (v) setGuardada(v.clave); }} /></Dialogo>
    </>
  );
}
