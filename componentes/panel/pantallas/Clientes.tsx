"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mas, WhatsApp } from "@/componentes/Iconos";
import { AreaTexto, Campo, Casilla, leerDecimal, leerMonto, Selector } from "@/componentes/ui/Campo";
import { fechasDeConsumo } from "@/lib/dominio/calculos";
import { fechaCorta, fechaLarga, kg, normalizar } from "@/lib/dominio/formato";
import type { Especie } from "@/lib/dominio/tipos";
import { enlaceWa, telefonoLegible } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Enlace, Falla, Grupo, useAccion, usePanel, Vacio } from "../contexto";
import { FilaDePedido } from "./Pedidos";

const cuando = (dias: number) => (dias > 1 ? `le quedan ${dias} días` : dias === 1 ? "se le termina mañana" : dias === 0 ? "se le termina hoy" : `se le terminó hace ${-dias} ${dias === -1 ? "día" : "días"}`);

export function Clientes({ datos: d }: { datos: DatosDe<"clientes"> }) {
  const { hacer, enviando, error } = useAccion();
  const [texto, setTexto] = useState("");
  const visibles = d.clientes.filter((c) => normalizar(`${c.nombre} ${c.telefono} ${c.barrio} ${c.mascotas}`).includes(normalizar(texto)));
  return (
    <>
      <Cabeza titulo="Clientes"><Enlace a="/clientes/nuevo" className="boton boton-azul"><Mas className="size-5" /> Agregar</Enlace></Cabeza>
      <Falla error={error} />
      <section aria-labelledby="avisar" className="mb-8 rounded-grande bg-blanco p-5">
        <h2 id="avisar" className="text-grande">Para avisar hoy</h2>
        {d.avisar.length === 0 ? <p className="mt-2">A nadie se le termina la bolsa en estos días.</p> : (
          <ul className="mt-2 divide-y divide-linea">
            {d.avisar.map((a) => (
              <li key={`${a.clienteId}${a.descripcion}`} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div><Enlace a={`/clientes/${a.clienteId}`} className="enlace">{a.nombre}</Enlace><p>{a.descripcion} {kg(a.contenidoKg)}: {cuando(a.diasQueQuedan)}</p></div>
                <div className="flex flex-wrap gap-2">
                  <a className="boton boton-azul" target="_blank" rel="noopener noreferrer" href={enlaceWa(a.telefono, a.mensaje)}><WhatsApp className="size-5" /> Escribirle</a>
                  <button type="button" className="boton boton-suave" disabled={enviando} onClick={() => hacer("cambiarConsumo", { clienteId: a.clienteId, descripcion: a.descripcion, hacer: "avisado" }, "Anotado")}>Ya le avisé</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-chico text-gris">Solo aparecen quienes aceptaron recibir avisos.</p>
      </section>
      <input type="search" aria-label="Buscar cliente" placeholder="Nombre, teléfono, barrio o mascota" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="mt-4">
        {visibles.length === 0 ? <Vacio>{texto ? "No encontramos a nadie." : "Todavía no hay clientes. Se suman solos con cada pedido."}</Vacio> : (
          <ul className="divide-y divide-linea rounded-grande bg-blanco px-5">{visibles.map((c) => <li key={c.id}><Enlace a={`/clientes/${c.id}`} className="block min-h-16 py-3"><strong>{c.nombre || "Sin nombre"}</strong><span className="block text-gris">{[c.telefono && telefonoLegible(c.telefono), c.barrio, c.mascotas].filter(Boolean).join(" · ")}</span></Enlace></li>)}</ul>
        )}
      </div>
    </>
  );
}

type F = DatosDe<"cliente">;
function Consumos({ d }: { d: F }) {
  const { hacer, enviando, error, campos } = useAccion();
  const [f, setF] = useState({ productoId: "", gramos: "", kilos: "", fecha: d.hoy });
  const kilos = leerDecimal(f.kilos);
  const gramos = leerMonto(f.gramos);
  const cuenta = kilos && gramos && gramos >= 5 && f.fecha ? fechasDeConsumo(f.fecha, kilos, gramos) : null;
  const c = d.cliente!;
  return (
    <Grupo titulo="Cuánto le dura" bajada={c.aceptaAvisos ? undefined : "No aceptó recibir avisos: no va a aparecer en «Para avisar hoy»."}>
      <ul className="divide-y divide-linea">
        {c.consumos.map((k) => (
          <li key={k.descripcion} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span><strong>{k.descripcion} {kg(k.contenidoKg)}</strong>, {k.gramosPorDia} g por día. Se termina el {fechaLarga(k.terminaEl)}.{k.avisadoEl && " Ya le avisaste."}</span>
            <button type="button" className="enlace min-h-12" disabled={enviando} aria-label={`Quitar ${k.descripcion}`} onClick={() => hacer("cambiarConsumo", { clienteId: c.id, descripcion: k.descripcion, hacer: "quitar" }, "Quitado")}>Quitar</button>
          </li>
        ))}
      </ul>
      <form noValidate className="mt-4 grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); hacer("guardarConsumo", { clienteId: c.id, productoId: f.productoId, gramosPorDia: gramos ?? 0, ultimaCompra: f.fecha, contenidoKg: kilos ?? 0 }, "Guardado"); }}>
        <Selector etiqueta="Alimento" value={f.productoId} onChange={(e) => { const p = d.productos.find((x) => x.id === e.target.value); setF({ ...f, productoId: e.target.value, kilos: p ? String(p.contenidoKg).replace(".", ",") : "" }); }}><option value="">Elegí uno</option>{d.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} {kg(p.contenidoKg)}</option>)}</Selector>
        <Campo etiqueta="Gramos por día" ayuda="Los que te diga el cliente." inputMode="numeric" value={f.gramos} onChange={(e) => setF({ ...f, gramos: e.target.value })} error={campos.gramosPorDia} />
        <Campo etiqueta="Kilos que compró" inputMode="decimal" value={f.kilos} onChange={(e) => setF({ ...f, kilos: e.target.value })} error={campos.contenidoKg} />
        <Campo etiqueta="¿Cuándo compró?" type="date" max={d.hoy} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} error={campos.ultimaCompra} />
        <div className="space-y-3 sm:col-span-2">
          {cuenta && <p role="status" className="text-medio">Le dura {cuenta.dias} días. Para avisarle el {fechaLarga(cuenta.avisarEl)}.</p>}
          {Object.keys(campos).length === 0 && <Falla error={error} />}
          <button className="boton boton-azul" disabled={enviando || !f.productoId}>Guardar consumo</button>
        </div>
      </form>
    </Grupo>
  );
}
export function ClienteFicha({ datos: d }: { datos: F }) {
  const router = useRouter();
  const { base, avisar } = usePanel();
  const { hacer, enviando, error, campos } = useAccion();
  const c = d.cliente;
  const dir = c?.direcciones[0];
  const [f, setF] = useState({ nombre: c?.nombre ?? "", telefono: c?.telefono ? telefonoLegible(c.telefono) : "", barrio: dir?.barrio ?? "", direccion: dir?.direccion ?? "", referencia: dir?.referencia ?? "", notas: c?.notas ?? "", aceptaAvisos: c?.aceptaAvisos ?? false });
  const [mascotas, setMascotas] = useState(c?.mascotas ?? []);
  const de = (k: keyof typeof f) => ({ value: String(f[k]), onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return (
    <>
      <Cabeza volver={["/clientes", "Volver a clientes"]} titulo={c ? c.nombre || "Sin nombre" : "Agregar cliente"}>
        {c?.telefono && <a className="boton boton-borde" target="_blank" rel="noopener noreferrer" href={enlaceWa(c.telefono)}><WhatsApp className="size-5" /> Escribirle</a>}
      </Cabeza>
      <form noValidate className="space-y-5" onSubmit={(e) => {
        e.preventDefault();
        const direcciones = f.barrio || f.direccion ? [{ barrio: f.barrio, direccion: f.direccion, referencia: f.referencia }, ...(c?.direcciones.slice(1) ?? [])] : (c?.direcciones.slice(1) ?? []);
        hacer("guardarCliente", { id: c?.id ?? null, nombre: f.nombre, telefono: f.telefono, direcciones, mascotas: mascotas.filter((m) => m.nombre.trim()), aceptaAvisos: f.aceptaAvisos, notas: f.notas }, ({ id }) => { avisar("Cliente guardado"); if (!c) router.push(`${base}/clientes/${id}`); });
      }}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Nombre" {...de("nombre")} error={campos.nombre} /><Campo etiqueta="WhatsApp" type="tel" {...de("telefono")} error={campos.telefono} />
          <Campo etiqueta="Barrio" opcional {...de("barrio")} /><Campo etiqueta="Calle y número" opcional {...de("direccion")} />
          <Campo etiqueta="Referencias" opcional {...de("referencia")} />
        </div>
        <fieldset>
          <legend className="mb-2 font-bold">Mascotas</legend>
          <div className="space-y-2">{mascotas.map((m, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label="Nombre de la mascota" className="campo" value={m.nombre} onChange={(e) => setMascotas(mascotas.map((x, n) => (n === i ? { ...x, nombre: e.target.value } : x)))} />
              <select aria-label={`¿Qué es ${m.nombre || "la mascota"}?`} className="campo w-28" value={m.especie} onChange={(e) => setMascotas(mascotas.map((x, n) => (n === i ? { ...x, especie: e.target.value as Especie } : x)))}><option value="perro">Perro</option><option value="gato">Gato</option></select>
              <button type="button" className="enlace min-h-12" aria-label={`Quitar ${m.nombre}`} onClick={() => setMascotas(mascotas.filter((_, n) => n !== i))}>Quitar</button>
            </div>
          ))}</div>
          {mascotas.length < 10 && <button type="button" className="enlace min-h-12" onClick={() => setMascotas([...mascotas, { nombre: "", especie: "perro" }])}>Agregar una mascota</button>}
        </fieldset>
        <AreaTexto etiqueta="Notas" opcional rows={2} {...de("notas")} />
        <Casilla checked={f.aceptaAvisos} onChange={(e) => setF({ ...f, aceptaAvisos: e.target.checked })}>Me dijo que quiere que le avisemos cuando se le termine la bolsa</Casilla>
        {Object.keys(campos).length === 0 && <Falla error={error} />}
        <button className="boton boton-azul" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
      </form>
      {c && <div className="mt-8"><Consumos key={c.consumos.length} d={d} /></div>}
      {c && <Grupo titulo="Pedidos" bajada={d.pedidos.length ? `El último, el ${fechaCorta(d.pedidos[0].creadoEl.slice(0, 10))}` : "Todavía no pidió nada."}><ul className="divide-y divide-linea">{d.pedidos.map((p) => <FilaDePedido key={p.id} p={p} />)}</ul></Grupo>}
    </>
  );
}
