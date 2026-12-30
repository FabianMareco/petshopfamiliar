"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cerrar, Mas, Menos } from "@/componentes/Iconos";
import { Campo, Casilla, leerMonto } from "@/componentes/ui/Campo";
import { buscar } from "@/lib/dominio/busqueda";
import { buscarZona, calcularEnvio } from "@/lib/dominio/envio";
import { kg, normalizar, pesos } from "@/lib/dominio/formato";
import type { Canal, MedioId, TipoEntrega } from "@/lib/dominio/tipos";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Falla, useAccion, usePanel } from "../contexto";

type D = DatosDe<"nuevoPedido">;
type Linea = { clave: string; productoId: string; nombre: string; porKilo: boolean; cantidad: number; precio: string };

export function Opciones<T extends string>({ titulo, nombre, valor, cambiar, opciones }: { titulo: string; nombre: string; valor: T; cambiar: (v: T) => void; opciones: readonly (readonly [T, string])[] }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{titulo}</legend>
      <div className="flex flex-wrap gap-2">{opciones.map(([v, n]) => <label key={v} className="chip min-h-12"><input type="radio" className="sr-only" name={nombre} checked={valor === v} onChange={() => cambiar(v)} />{n}</label>)}</div>
    </fieldset>
  );
}

export function NuevoPedido({ datos: d }: { datos: D }) {
  const router = useRouter();
  const { base, avisar } = usePanel();
  const { hacer, enviando, error, campos } = useAccion();
  const [clave] = useState(() => crypto.randomUUID());
  const [canal, setCanal] = useState<Exclude<Canal, "web">>("whatsapp");
  const [consulta, setConsulta] = useState("");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [cliente, setCliente] = useState<{ id: string | null; nombre: string; telefono: string }>({ id: null, nombre: "", telefono: "" });
  const [tipo, setTipo] = useState<TipoEntrega>("envio");
  const [lugar, setLugar] = useState({ barrio: "", direccion: "", referencia: "" });
  const [envioEscrito, setEnvio] = useState<string | null>(null);
  const [fecha, setFecha] = useState("");
  const [medio, setMedio] = useState<MedioId>("transferencia");
  const [yaEsta, setYaEsta] = useState(false);

  const enFeria = canal !== "whatsapp";
  const resultados = consulta.trim() ? buscar(d.productos, consulta).slice(0, 6) : [];
  const parecidos = cliente.id || cliente.nombre.length < 2 ? [] : d.clientes.filter((c) => normalizar(`${c.nombre} ${c.telefono}`).includes(normalizar(cliente.nombre))).slice(0, 4);
  const sugerido = tipo === "envio" ? (lugar.barrio ? calcularEnvio(d.zonas, tipo, lugar.barrio) : null) : 0;
  const envio = tipo !== "envio" ? 0 : envioEscrito !== null ? leerMonto(envioEscrito) : sugerido;
  const montos = lineas.map((l) => leerMonto(l.precio));
  const total = lineas.length === 0 || montos.includes(null) || envio === null ? null : lineas.reduce((s, l, i) => s + montos[i]! * l.cantidad, envio);
  const cambiar = (c: string, x: Partial<Linea>) => setLineas(lineas.map((l) => (l.clave === c ? { ...l, ...x } : l)));
  function agregar(p: D["productos"][number], porKilo = false) {
    const c = `${p.id}${porKilo}`;
    const ya = lineas.find((l) => l.clave === c);
    if (ya) cambiar(c, { cantidad: ya.cantidad + 1 });
    else setLineas([...lineas, { clave: c, productoId: p.id, porKilo, nombre: `${p.nombre} ${porKilo ? "por kilo" : kg(p.contenidoKg)}`, cantidad: 1, precio: String((porKilo ? p.precioKilo : p.precio) ?? "") }]);
    setConsulta("");
  }
  function elegirCanal(c: typeof canal) {
    setCanal(c);
    // En la feria y en el local lo normal es que se lo lleven puesto y paguen ahí.
    setTipo(c === "whatsapp" ? "envio" : c === "feria" ? "retiro_feria" : "retiro_local");
    setYaEsta(c !== "whatsapp");
    setMedio(c === "whatsapp" ? "transferencia" : "efectivo");
  }
  return (
    <>
      <Cabeza volver={["/pedidos", "Volver a pedidos"]} titulo="Cargar pedido" />
      <form
        noValidate className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]"
        onSubmit={(e) => {
          e.preventDefault();
          hacer("pedidoManual", {
            clave, canal, clienteId: cliente.id, nombre: cliente.nombre || (enFeria ? "Venta en el momento" : ""), telefono: cliente.telefono,
            items: lineas.map((l, i) => ({ productoId: l.productoId, cantidad: l.cantidad, porKilo: l.porKilo, precio: montos[i] })),
            entrega: { tipo, ...(tipo === "envio" ? lugar : { barrio: "", direccion: "", referencia: "" }), fecha: fecha || null },
            envio, medio, entregadoYa: yaEsta && tipo !== "envio",
          }, ({ id, numero }) => {
            avisar(`${numero} guardado`);
            router.push(`${base}/pedidos/${id}`);
          });
        }}
      >
        <div className="space-y-7">
          <Opciones titulo="¿Por dónde llegó?" nombre="canal" valor={canal} cambiar={elegirCanal} opciones={[["whatsapp", "WhatsApp o teléfono"], ["feria", "Feria"], ["local", "Local"]]} />
          <div>
            <Campo etiqueta="¿Qué lleva?" type="search" placeholder="Pedigree, piedras…" autoComplete="off" value={consulta} onChange={(e) => setConsulta(e.target.value)} error={campos.items} />
            {consulta.trim() && (
              <ul className="mt-2 divide-y divide-linea rounded-medio bg-blanco px-4">
                {resultados.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <button type="button" onClick={() => agregar(p)} className="flex min-h-14 flex-1 items-center justify-between gap-3 py-2 text-left"><span><strong>{p.nombre} {kg(p.contenidoKg)}</strong>{p.libres !== null && <span className="text-gris"> · {p.libres === 0 ? "sin stock" : `quedan ${p.libres}`}</span>}</span><span className="precio">{p.precio === null ? "sin precio" : pesos(p.precio)}</span></button>
                    {p.precioKilo !== null && <button type="button" onClick={() => agregar(p, true)} className="chip min-h-12">Por kilo</button>}
                  </li>
                ))}
                {resultados.length === 0 && <li className="py-4">No está en la lista. <span className="text-gris">Agregalo en Productos.</span></li>}
              </ul>
            )}
            {lineas.length > 0 && (
              <ul className="mt-3 divide-y divide-linea border-y border-linea">
                {lineas.map((l) => (
                  <li key={l.clave} className="py-3">
                    <div className="flex items-center justify-between gap-2"><strong>{l.nombre}</strong><button type="button" aria-label={`Quitar ${l.nombre}`} className="grid size-12 place-items-center" onClick={() => setLineas(lineas.filter((x) => x !== l))}><Cerrar className="size-5" /></button></div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-full bg-azul-claro">
                        <button type="button" aria-label={`Uno menos de ${l.nombre}`} disabled={l.cantidad <= 1} className="grid size-12 place-items-center disabled:opacity-40" onClick={() => cambiar(l.clave, { cantidad: l.cantidad - 1 })}><Menos className="size-5" /></button>
                        <span className="numeros min-w-8 text-center font-bold">{l.cantidad}</span>
                        <button type="button" aria-label={`Uno más de ${l.nombre}`} disabled={l.cantidad >= 50} className="grid size-12 place-items-center disabled:opacity-40" onClick={() => cambiar(l.clave, { cantidad: l.cantidad + 1 })}><Mas className="size-5" /></button>
                      </div>
                      <input aria-label={`Precio de ${l.nombre}`} inputMode="numeric" placeholder="Precio" className="campo numeros" value={l.precio} onChange={(e) => cambiar(l.clave, { precio: e.target.value })} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="relative">
              <Campo etiqueta="Cliente" opcional={enFeria} autoComplete="off" value={cliente.nombre} onChange={(e) => setCliente({ id: null, telefono: cliente.id ? "" : cliente.telefono, nombre: e.target.value })} error={campos.nombre} />
              {parecidos.length > 0 && (
                <ul className="absolute inset-x-0 z-10 mt-1 divide-y divide-linea rounded-medio bg-blanco px-4 ring-1 ring-borde">
                  {parecidos.map((c) => <li key={c.id}><button type="button" className="min-h-12 w-full text-left" onClick={() => { setCliente({ id: c.id, nombre: c.nombre, telefono: c.telefono }); if (c.direccion) { setLugar(c.direccion); setEnvio(null); } }}><strong>{c.nombre}</strong>{c.direccion?.barrio && <span className="text-gris">, {c.direccion.barrio}</span>}</button></li>)}
                </ul>
              )}
            </div>
            <Campo etiqueta="Teléfono" opcional type="tel" value={cliente.telefono} onChange={(e) => setCliente({ ...cliente, id: null, telefono: e.target.value })} error={campos.telefono} />
          </div>
          <Opciones titulo="Entrega" nombre="tipo" valor={tipo} cambiar={(v) => { setTipo(v); if (v === "envio") setYaEsta(false); }} opciones={[["envio", "Se lo llevamos"], ["retiro_local", "En el local"], ["retiro_feria", "En la feria"]]} />
          {tipo === "envio" ? (
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo etiqueta="Barrio" list="barrios" autoComplete="off" value={lugar.barrio} onChange={(e) => { setLugar({ ...lugar, barrio: e.target.value }); setEnvio(null); }} />
                <datalist id="barrios">{d.zonas.map((z) => <option key={z.id} value={z.barrio} />)}</datalist>
                <Campo etiqueta="Calle y número" value={lugar.direccion} onChange={(e) => setLugar({ ...lugar, direccion: e.target.value })} />
                <Campo etiqueta="Envío" ayuda={lugar.barrio && buscarZona(d.zonas, lugar.barrio)?.modo === "sin_cargo" ? "Sin cargo en esa zona" : "Si es sin cargo, poné 0"} inputMode="numeric" value={envioEscrito ?? (sugerido === null ? "" : String(sugerido))} onChange={(e) => setEnvio(e.target.value)} />
                <Campo etiqueta="Día" opcional type="date" min={d.hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>
              <Campo etiqueta="Referencias" opcional value={lugar.referencia} onChange={(e) => setLugar({ ...lugar, referencia: e.target.value })} />
            </div>
          ) : (
            <Casilla checked={yaEsta} onChange={(e) => setYaEsta(e.target.checked)}>Ya se lo llevó y pagó</Casilla>
          )}
          <Opciones titulo="¿Cómo paga?" nombre="medio" valor={medio} cambiar={setMedio} opciones={[["transferencia", "Transferencia"], ["efectivo", "Efectivo"]]} />
        </div>
        <aside className="rounded-grande bg-blanco p-5 lg:sticky lg:top-6" aria-label="Total">
          <p className="flex items-baseline justify-between gap-3 font-bold"><span>Total</span><span className="precio text-seccion">{total === null ? (lineas.length === 0 ? "$ 0" : "A cerrar") : pesos(total)}</span></p>
          {total === null && lineas.length > 0 && <p className="mt-1 text-gris">Falta un precio o el envío. Podés guardarlo igual y cerrarlo después.</p>}
          <div className="mt-3"><Falla error={error} /></div>
          <button className="boton boton-azul mt-4 w-full" disabled={enviando || lineas.length === 0}>{enviando ? "Guardando…" : yaEsta ? "Guardar venta" : "Guardar pedido"}</button>
        </aside>
      </form>
    </>
  );
}
