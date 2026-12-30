"use client";
import { useState } from "react";
import { Mas } from "@/componentes/Iconos";
import { leerMonto } from "@/componentes/ui/Campo";
import { buscar } from "@/lib/dominio/busqueda";
import { kg, pesos, porcentaje } from "@/lib/dominio/formato";
import type { DatosDe, ProductoPanel } from "@/lib/panel/vistas";
import { AvisoKilo } from "../AvisoKilo";
import { Cabeza, Enlace, Falla, useAccion, Vacio } from "../contexto";

type D = DatosDe<"productos">;
const FILTROS = [["todos", "Todos"], ["revisar", "Revisar precio"], ["especie", "¿Perro o gato?"], ["baja", "Ganancia baja"], ["stock", "Sin cantidad"], ["ocultos", "Ocultos"]] as const;
type Filtro = (typeof FILTROS)[number][0];

function cumple(p: ProductoPanel, f: Filtro, minima: number | null): boolean {
  if (f === "revisar") return !p.precioRevisado || p.precio === null;
  if (f === "especie") return p.especie === null;
  if (f === "baja") return p.gana !== null && (p.gana.pesos <= 0 || (minima !== null && p.gana.fraccion * 100 < minima));
  if (f === "stock") return p.stock === null;
  if (f === "ocultos") return !p.publicado;
  return true;
}
function RevisarPrecio({ p }: { p: ProductoPanel }) {
  const { hacer, enviando, error } = useAccion();
  const [valor, setValor] = useState(String(p.precio ?? p.precioLeido ?? ""));
  const monto = leerMonto(valor);
  return (
    <div className="mt-3 rounded-medio bg-naranja-claro p-3">
      <p>{p.precio === null ? (p.precioLeido ? `En la planilla parece decir ${pesos(p.precioLeido)}. La página dice «Consultar precio».` : "No tiene precio. La página dice «Consultar precio».") : "Este precio salió de la planilla. Fijate si está bien."}{p.notaInterna && ` ${p.notaInterna}`}</p>
      <div className="mt-2 flex gap-2">
        <input aria-label={`Precio de ${p.nombre}`} inputMode="numeric" className="campo numeros" value={valor} onChange={(e) => setValor(e.target.value)} />
        <button type="button" className="boton boton-azul shrink-0 whitespace-nowrap" disabled={enviando || !monto} onClick={() => monto && hacer("confirmarPrecio", { id: p.id, precio: monto }, "Precio confirmado")}>Está bien</button>
      </div>
      <Falla error={error} />
    </div>
  );
}
function Stock({ p }: { p: ProductoPanel }) {
  const { hacer, enviando, error } = useAccion();
  const actual = p.stock === null ? "" : String(p.stock);
  const [valor, setValor] = useState(actual);
  const n = valor.trim() === "" ? null : leerMonto(valor);
  return (
    <div className="flex items-center gap-2">
      <label className="flex items-center gap-2">Quedan <input inputMode="numeric" aria-label={`Cantidad de ${p.nombre} ${kg(p.contenidoKg)}`} placeholder="?" className="campo numeros w-20 text-center" value={valor} onChange={(e) => setValor(e.target.value)} /></label>
      {valor !== actual && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("cambiarStock", { id: p.id, stock: n }, "Cantidad guardada")}>Guardar</button>}
      {p.stock !== null && p.libres !== p.stock && <span className="text-chico text-gris">{p.stock - (p.libres ?? 0)} apartadas</span>}
      <Falla error={error} />
    </div>
  );
}
export function Productos({ datos: d, params }: { datos: D; params: Record<string, string | undefined> }) {
  const [filtro, setFiltro] = useState<Filtro>(FILTROS.find(([f]) => f === params.ver)?.[0] ?? "todos");
  const [texto, setTexto] = useState("");
  const filtrados = d.productos.filter((p) => cumple(p, filtro, d.minima));
  const visibles = texto.trim() ? buscar(filtrados, texto) : filtrados;
  const cuenta = (f: Filtro) => d.productos.filter((p) => cumple(p, f, d.minima)).length;
  return (
    <>
      <Cabeza titulo="Productos y precios">
        <Enlace a="/productos/aumento" className="boton boton-azul">Aumentar una marca</Enlace>
        <Enlace a="/productos/lista" className="boton boton-suave">Lista para WhatsApp</Enlace>
        <Enlace a="/productos/historial" className="boton boton-suave">Cambios</Enlace>
        <Enlace a="/productos/nuevo" className="boton boton-suave"><Mas className="size-5" /> Agregar</Enlace>
      </Cabeza>
      <input type="search" aria-label="Buscar producto" placeholder="Marca o producto" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="-mx-5 my-4 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:px-1">
        {FILTROS.filter(([f]) => f === "todos" || f === filtro || cuenta(f) > 0).map(([f, n]) => <button key={f} type="button" className="chip min-h-12" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{n} ({cuenta(f)})</button>)}
      </div>
      {visibles.length === 0 ? <Vacio>No hay productos acá.</Vacio> : (
        <ul className="divide-y divide-linea rounded-grande bg-blanco px-5">
          {visibles.map((p) => {
            const baja = cumple(p, "baja", d.minima);
            return (
              <li key={p.id} className="py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0"><h2 className="text-medio"><Enlace a={`/productos/${p.id}`} className="underline decoration-linea underline-offset-4">{p.nombre} {kg(p.contenidoKg)}</Enlace></h2>{!p.publicado && <p className="text-chico text-gris">No se ve en la página</p>}{filtro !== "revisar" && cumple(p, "revisar", null) && <button type="button" className="enlace min-h-12 text-chico" aria-label={`Falta revisar el precio de ${p.nombre}`} onClick={() => { setTexto(p.nombre); setFiltro("revisar"); }}>Falta revisar el precio</button>}</div>
                  <p className="precio whitespace-nowrap text-medio">{p.precio === null ? "Consultar" : pesos(p.precio)}</p>
                </div>
                <p className="text-gris">{p.costo ? <>Costo {pesos(p.costo.costoUnidad)}{p.gana && <>. <span className={baja ? "font-bold text-rojo" : ""}>Ganás {pesos(p.gana.pesos)} ({porcentaje(p.gana.fraccion)}){baja && ", es poco"}</span></>}</> : "Sin costo cargado"}{p.costo?.precioKilo != null && `. Por kilo ${pesos(p.costo.precioKilo)}${d.kilo.habilitado ? "" : ", no se ve en la página"}`}</p>
                <div className="mt-2"><Stock key={p.stock} p={p} /></div>
                {filtro === "revisar" && cumple(p, "revisar", null) && <RevisarPrecio key={p.precio} p={p} />}
              </li>
            );
          })}
        </ul>
      )}
      {!d.kilo.habilitado && <div className="mt-8"><AvisoKilo /></div>}
    </>
  );
}
