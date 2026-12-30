"use client";
import { useState } from "react";
import { WhatsApp } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { Campo, leerMonto, Selector } from "@/componentes/ui/Campo";
import { fechaCorta, fechaLocal, kg } from "@/lib/dominio/formato";
import type { Encargo } from "@/lib/dominio/tipos";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Falla, Grupo, useAccion } from "../contexto";

type D = DatosDe<"compras">;
type Renglon = { clave: string; productoId: string | null; encargoId: string | null; descripcion: string; nota: string; sugerido: number };
const describir = (e: Encargo) => `${e.marca} ${e.tipo}${e.contenidoKg ? ` ${kg(e.contenidoKg)}` : ""}`;

function Pedir({ d }: { d: D }) {
  const { hacer, enviando, error } = useAccion();
  const [extra, setExtra] = useState<Renglon[]>([]);
  const [elegidos, setElegidos] = useState<Record<string, string>>({});
  const [proveedor, setProveedor] = useState("");
  const renglones: Renglon[] = [
    ...d.faltan.map((p) => ({ clave: p.id, productoId: p.id, encargoId: null, descripcion: `${p.nombre} ${kg(p.contenidoKg)}`, nota: p.libres === 0 ? "no queda" : `quedan ${p.libres}`, sugerido: p.sugerido })),
    ...d.encargos.filter((e) => e.estado === "pendiente").map((e) => ({ clave: e.id, productoId: null, encargoId: e.id, descripcion: describir(e), nota: `encargo de ${e.contacto.nombre}`, sugerido: 1 })),
    ...extra,
  ];
  const items = renglones.filter((r) => r.clave in elegidos).map((r) => ({ productoId: r.productoId, encargoId: r.encargoId, descripcion: r.descripcion, cantidad: leerMonto(elegidos[r.clave]) ?? 0 }));
  return (
    <Grupo titulo="Para pedirle al proveedor" bajada={d.hayMinimos ? "Lo que está por debajo del mínimo y lo que encargaron los clientes." : "Todavía ningún producto tiene un mínimo. Poné «Avisar cuando queden» en cada uno y aparece solo acá."}>
      <ul className="divide-y divide-linea">
        {renglones.map((r) => (
          <li key={r.clave} className="flex items-center gap-3 py-2">
            <label className="flex min-h-12 flex-1 items-center gap-3">
              <input type="checkbox" className="size-6 shrink-0 accent-azul" checked={r.clave in elegidos} onChange={(e) => { const n = { ...elegidos }; if (e.target.checked) n[r.clave] = String(r.sugerido); else delete n[r.clave]; setElegidos(n); }} />
              <span><strong>{r.descripcion}</strong> <span className="text-gris">{r.nota}</span></span>
            </label>
            {r.clave in elegidos && <input aria-label={`Cuántos de ${r.descripcion}`} inputMode="numeric" className="campo numeros w-20 text-center" value={elegidos[r.clave]} onChange={(e) => setElegidos({ ...elegidos, [r.clave]: e.target.value })} />}
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <Selector etiqueta="Sumar otro producto" value="" onChange={(e) => {
          const p = d.productos.find((x) => x.id === e.target.value);
          if (!p) return;
          if (!renglones.some((r) => r.clave === p.id)) setExtra([...extra, { clave: p.id, productoId: p.id, encargoId: null, descripcion: `${p.nombre} ${kg(p.contenidoKg)}`, nota: "", sugerido: 1 }]);
          setElegidos({ ...elegidos, [p.id]: elegidos[p.id] ?? "1" });
        }}>
          <option value="">Elegí un producto</option>{d.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} {kg(p.contenidoKg)}</option>)}
        </Selector>
        <Campo etiqueta="Proveedor" opcional value={proveedor} onChange={(e) => setProveedor(e.target.value)} />
      </div>
      <Falla error={error} />
      {items.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("crearCompra", { proveedor, items }, () => { setElegidos({}); setExtra([]); })}>Anotar como pedido</button>
          <BotonCopiar texto={() => `Hola, te hago un pedido:\n${items.map((i) => `${i.cantidad} × ${i.descripcion}`).join("\n")}`.replaceAll("\u00a0", " ")}>Copiar para mandarlo</BotonCopiar>
        </div>
      )}
    </Grupo>
  );
}
export function Compras({ datos: d }: { datos: D }) {
  const { hacer, enviando, error } = useAccion();
  const pedidas = d.compras.filter((c) => c.estado === "pedida");
  const recibidas = d.compras.filter((c) => c.estado === "recibida").slice(0, 8);
  const encargos = d.encargos.filter((e) => ["pendiente", "pedido", "llego"].includes(e.estado));
  const ESTADO = { pendiente: "sin pedir", pedido: "pedido al proveedor", llego: "llegó", entregado: "entregado", cancelado: "cancelado" };
  return (
    <>
      <Cabeza titulo="Compras y encargos" />
      <Falla error={error} />
      {pedidas.length > 0 && (
        <section aria-label="En camino" className="mb-8 grid gap-3">
          {pedidas.map((c) => (
            <article key={c.id} className="rounded-grande bg-blanco p-5">
              <h2 className="text-medio">{c.proveedor || "Compra"}, pedida el {fechaCorta(fechaLocal(c.creadaEl))}</h2>
              <ul className="my-3">{c.items.map((i, n) => <li key={n}><strong>{i.cantidad} ×</strong> {i.descripcion}</li>)}</ul>
              <div className="flex flex-wrap gap-2"><button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("cerrarCompra", { id: c.id, recibida: true }, "Recibida: sumamos el stock")}>Llegó, sumar al stock</button><button type="button" className="boton boton-suave" disabled={enviando} onClick={() => hacer("cerrarCompra", { id: c.id, recibida: false }, "Compra cancelada")}>No viene</button></div>
            </article>
          ))}
        </section>
      )}
      <Pedir d={d} />
      <Grupo titulo="Encargos de clientes" bajada="Llegan desde «Lo conseguimos por pedido» de la página.">
        {encargos.length === 0 ? <p>No hay encargos abiertos.</p> : (
          <ul className="divide-y divide-linea">
            {encargos.map((e) => (
              <li key={e.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div><p className="font-bold">{describir(e)}</p><p className="text-gris">{e.contacto.nombre}, {fechaCorta(fechaLocal(e.creadoEl))}, {ESTADO[e.estado]}</p></div>
                <div className="flex flex-wrap gap-2">
                  <a className="boton boton-suave" target="_blank" rel="noopener noreferrer" href={enlaceWa(e.contacto.telefono, e.estado === "llego" ? `Hola, ${e.contacto.nombre.split(" ")[0]}. Ya llegó ${describir(e)}. ¿Cuándo te lo llevamos?`.replaceAll("\u00a0", " ") : undefined)}><WhatsApp className="size-5" /> {e.estado === "llego" ? "Avisar que llegó" : "Escribir"}</a>
                  {e.estado === "llego" && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("cambiarEncargo", { id: e.id, estado: "entregado" }, "Encargo entregado")}>Entregado</button>}
                  <button type="button" className="min-h-12 px-3 font-bold text-gris" disabled={enviando} aria-label={`Cancelar encargo de ${e.contacto.nombre}`} onClick={() => hacer("cambiarEncargo", { id: e.id, estado: "cancelado" }, "Encargo cancelado")}>Cancelar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Grupo>
      {recibidas.length > 0 && <Grupo titulo="Últimas recibidas"><ul className="space-y-2">{recibidas.map((c) => <li key={c.id}><strong>{fechaCorta(fechaLocal(c.recibidaEl!))}</strong>{c.proveedor && `, ${c.proveedor}`}: {c.items.map((i) => `${i.cantidad} × ${i.descripcion}`).join(", ")}</li>)}</ul></Grupo>}
    </>
  );
}
