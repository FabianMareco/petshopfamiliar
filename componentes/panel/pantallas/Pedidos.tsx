"use client";
import { useState } from "react";
import { Mas } from "@/componentes/Iconos";
import { estaCerrado, NOMBRE_ESTADO } from "@/lib/dominio/estados";
import { fechaCorta, fechaHora, fechaLocal, normalizar, pesos } from "@/lib/dominio/formato";
import type { EstadoPedido } from "@/lib/dominio/tipos";
import type { DatosDe, FilaPedido } from "@/lib/panel/vistas";
import { Cabeza, Enlace, Falla, useAccion, Vacio } from "../contexto";

const TONO: Record<EstadoPedido, string> = {
  a_confirmar: "bg-naranja text-tinta", comprobante_enviado: "bg-naranja text-tinta",
  esperando_pago: "bg-azul-claro text-azul-hondo", pagado: "bg-verde-claro text-verde", preparando: "bg-azul-claro text-azul-hondo", en_reparto: "bg-azul text-blanco",
  entregado: "bg-verde-claro text-verde", vencido: "bg-linea text-tinta", cancelado: "bg-linea text-tinta", no_entregado: "bg-rojo-claro text-rojo",
};
const MOTIVO = { disponibilidad: "ver si hay", precio: "revisar un precio", envio: "cotizar el envío", efectivo: "paga en efectivo" };
export function Estado({ estado }: { estado: EstadoPedido }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-chico font-bold ${TONO[estado]}`}>{NOMBRE_ESTADO[estado]}</span>;
}
export function FilaDePedido({ p }: { p: FilaPedido }) {
  const { hacer, enviando, error } = useAccion();
  const paso =
    p.estado === "pagado" ? (["preparando", "Preparar"] as const) : p.estado === "preparando" && p.tipo === "envio" ? (["en_reparto", "Sale a reparto"] as const) : null;
  const urgente = p.estado === "a_confirmar" || p.estado === "comprobante_enviado";
  return (
    <li className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Estado estado={p.estado} /><span className="text-chico text-gris">{p.numero} · {fechaHora(p.creadoEl)}</span></div>
        <h3 className="mt-1.5 text-medio"><Enlace a={`/pedidos/${p.id}`} className="underline decoration-linea underline-offset-4">{p.nombre || "Sin nombre"}{p.barrio && `, ${p.barrio}`}</Enlace></h3>
        <p>{p.detalle}</p>
        <p className="text-gris"><strong className="precio text-tinta">{p.total === null ? "Total a cerrar" : pesos(p.total)}</strong>{p.motivos.length > 0 && p.estado === "a_confirmar" && ` · ${p.motivos.map((m) => MOTIVO[m]).join(", ")}`}{p.fechaEntrega && ` · entrega ${fechaCorta(p.fechaEntrega)}`}{p.devolver && " · falta devolver la plata"}</p>
        <Falla error={error} />
      </div>
      {paso ? (
        <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("avanzarPedido", { id: p.id, a: paso[0] }, `${p.numero}: ${NOMBRE_ESTADO[paso[0]].toLowerCase()}`)}>{paso[1]}</button>
      ) : (
        <Enlace a={`/pedidos/${p.id}`} className={`boton ${urgente ? "boton-azul" : "boton-suave"}`}>{p.estado === "a_confirmar" ? "Confirmar" : p.estado === "comprobante_enviado" ? "Revisar" : "Abrir"}</Enlace>
      )}
    </li>
  );
}

const ORDEN: EstadoPedido[] = ["comprobante_enviado", "a_confirmar", "pagado", "preparando", "en_reparto", "no_entregado", "esperando_pago", "vencido"];
export function Pedidos({ datos, params }: { datos: DatosDe<"pedidos">; params: Record<string, string | undefined> }) {
  const [ver, setVer] = useState(params.ver ?? "abiertos");
  const [texto, setTexto] = useState("");
  const { pedidos, hoy } = datos;
  const cuenta = (e: string) => pedidos.filter((p) => p.estado === e).length;
  const consulta = normalizar(texto);
  const visibles = pedidos.filter((p) => {
    if (consulta) return normalizar(`${p.nombre} ${p.numero} ${p.barrio} ${p.telefono}`).includes(consulta);
    if (ver === "abiertos") return !estaCerrado(p.estado) || p.devolver;
    if (ver === "devolver") return p.devolver;
    if (ver === "cerrados") return estaCerrado(p.estado);
    return p.estado === ver;
  });
  if (ver === "abiertos" && !consulta) visibles.sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || a.creadoEl.localeCompare(b.creadoEl));
  const filtros = [["abiertos", "Abiertos"], ...ORDEN.filter((e) => cuenta(e) > 0).map((e) => [e, `${NOMBRE_ESTADO[e]} (${cuenta(e)})`]), ["cerrados", "Terminados"]];
  const entregadosHoy = pedidos.filter((p) => p.estado === "entregado" && fechaLocal(p.creadoEl) === hoy).length;
  return (
    <>
      <Cabeza titulo="Pedidos" bajada={entregadosHoy > 0 ? `${entregadosHoy === 1 ? "Uno ya entregado" : `${entregadosHoy} ya entregados`} de los de hoy` : undefined}>
        <Enlace a="/pedidos/nuevo" className="boton boton-azul"><Mas className="size-5" /> Cargar pedido</Enlace>
      </Cabeza>
      <input type="search" aria-label="Buscar pedido" placeholder="Nombre, número o barrio" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="-mx-5 my-4 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:px-1">
        {filtros.map(([v, n]) => <button key={v} type="button" className="chip min-h-12" aria-pressed={!consulta && ver === v} onClick={() => { setVer(v); setTexto(""); }}>{n}</button>)}
      </div>
      <h2 className="sr-only">Resultados</h2>
      {visibles.length === 0 ? <Vacio>{consulta ? "No encontramos ese pedido." : ver === "abiertos" ? "No hay pedidos abiertos." : "No hay pedidos en este estado."}</Vacio> : <ul className="divide-y divide-linea rounded-grande bg-blanco px-5">{visibles.map((p) => <FilaDePedido key={p.id} p={p} />)}</ul>}
    </>
  );
}
