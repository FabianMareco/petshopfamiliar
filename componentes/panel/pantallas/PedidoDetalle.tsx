"use client";
import { useState } from "react";
import { Alerta, Mapa, WhatsApp } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { AreaTexto, Campo, Casilla, leerMonto } from "@/componentes/ui/Campo";
import { NOMBRE_ESTADO } from "@/lib/dominio/estados";
import { fechaHora, kg, pesos, sumarDias } from "@/lib/dominio/formato";
import { enlaceWa, telefonoLegible } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Dialogo, Falla, Grupo, useAccion, useDialogo, usePanel } from "../contexto";
import { BotonEntregado, BotonNoEntregado } from "./Cobro";
import { Estado } from "./Pedidos";

type D = DatosDe<"pedido">;
const CANAL = { web: "la página", whatsapp: "WhatsApp", feria: "la feria", local: "el local" };
export const enlaceMapa = (direccion: string, barrio: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${direccion}, ${barrio}, Buenos Aires, Argentina`)}`;

function Confirmar({ d }: { d: D }) {
  const p = d.pedido;
  const { hacer, enviando, error } = useAccion();
  const [envio, setEnvio] = useState(p.envio === null ? "" : String(p.envio));
  const [precios, setPrecios] = useState(p.items.map((i) => (i.precio === null ? "" : String(i.precio))));
  const [seguir, setSeguir] = useState(false);
  const montos = precios.map(leerMonto);
  const valorEnvio = p.entrega.tipo === "envio" ? leerMonto(envio) : 0;
  const total = montos.some((m) => m === null) || valorEnvio === null ? null : montos.reduce<number>((s, m, i) => s + m! * p.items[i].cantidad, valorEnvio);
  const faltaStock = error?.codigo === "sin_stock" || seguir;
  return (
    <div className="space-y-4">
      <h2 className="text-grande">{p.estado === "vencido" ? "Reabrir el pedido" : "Cerrá el total"}</h2>
      <p>{p.motivosRevision.includes("disponibilidad") ? "Fijate si tenés la mercadería y completá lo que falte." : "Completá lo que falte."}</p>
      {p.items.map((i, n) => (
        <Campo key={`${i.productoId}${i.porKilo}`} etiqueta={`${i.nombre} ${i.porKilo ? "por kilo" : kg(i.contenidoKg)}`} ayuda={`Precio de cada ${i.porKilo ? "kilo" : "una"}. Lleva ${i.cantidad}.`} inputMode="numeric" value={precios[n]} onChange={(e) => setPrecios(precios.map((x, k) => (k === n ? e.target.value : x)))} />
      ))}
      {p.entrega.tipo === "envio" && <Campo etiqueta={`Envío a ${p.entrega.barrio}`} ayuda="Si es sin cargo, poné 0." inputMode="numeric" value={envio} onChange={(e) => setEnvio(e.target.value)} />}
      {faltaStock && <Casilla checked={seguir} onChange={(e) => setSeguir(e.target.checked)}>Lo conseguimos igual. Seguir sin stock.</Casilla>}
      <Falla error={error} />
      <p className="flex items-baseline justify-between border-t border-linea pt-4 font-bold"><span>Total</span><span className="precio text-seccion">{total === null ? "Falta un dato" : pesos(total)}</span></p>
      <button type="button" className="boton boton-azul w-full" disabled={enviando || total === null} onClick={() => hacer("confirmarPedido", { id: p.id, envio: valorEnvio, precios: montos, seguirSinStock: seguir }, p.pago.medio === "efectivo" ? "Confirmado, a preparar" : "Confirmado. Avisale para que transfiera")}>{p.pago.medio === "efectivo" ? "Confirmar y preparar" : "Confirmar y pedir la transferencia"}</button>
    </div>
  );
}
function Comprobante({ d }: { d: D }) {
  const { urlComprobante } = usePanel();
  const { hacer, enviando, error } = useAccion();
  const rechazo = useDialogo();
  const [motivo, setMotivo] = useState("");
  const c = d.comprobantes[0];
  if (!c) return null;
  const url = urlComprobante(c.id);
  return (
    <div>
      <p className="flex gap-3 rounded-medio bg-naranja-claro p-4 font-bold"><Alerta className="size-6 shrink-0" /> Antes de aprobar, fijate en tu cuenta que la plata haya entrado. Un comprobante se puede falsificar.</p>
      {c.repetidoEn.length > 0 && <p role="alert" className="mt-3 rounded-medio bg-rojo-claro p-4 font-bold text-rojo">Este mismo archivo ya se usó en {c.repetidoEn.join(" y ")}.</p>}
      <div className="mt-5 grid gap-6 lg:grid-cols-[3fr_2fr]">
        {c.tipo === "application/pdf" ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-40 items-center justify-center rounded-medio bg-nube"><span className="enlace">Abrir el PDF</span></a>
        ) : (
          <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-medio bg-nube">
            {/* Es privado y vence: no pasa por el optimizador de imágenes. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Comprobante del pedido ${d.pedido.numero}`} className="mx-auto max-h-[70dvh] rounded-medio object-contain" />
          </a>
        )}
        <div className="flex flex-col justify-center">
          <p>Tiene que haber entrado</p>
          <p className="precio text-seccion">{pesos(d.pedido.total ?? 0)}</p>
          <p className="mt-1 text-gris">{d.pedido.contacto.nombre}, {fechaHora(c.subidoEl)} h</p>
          <div className="mt-5 grid gap-2">
            <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("aprobarPago", { id: d.pedido.id }, "Pago aprobado")}>Aprobar</button>
            <button type="button" className="boton boton-rojo" disabled={enviando} onClick={() => rechazo.current?.showModal()}>Rechazar</button>
          </div>
          <div className="mt-3"><Falla error={error} /></div>
        </div>
      </div>
      <Dialogo referencia={rechazo} titulo="¿Por qué lo rechazás?">
        <div className="mb-4 flex flex-wrap gap-2">
          {["La plata todavía no entró", "El monto no coincide", "No se lee bien"].map((m) => <button key={m} type="button" className="chip min-h-12" aria-pressed={motivo === m} onClick={() => setMotivo(m)}>{m}</button>)}
        </div>
        <AreaTexto etiqueta="Lo que va a leer el cliente" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        <div className="mt-4 flex gap-2">
          <button type="button" className="boton boton-rojo flex-1" disabled={enviando || !motivo.trim()} onClick={() => hacer("rechazarPago", { id: d.pedido.id, motivo }, () => rechazo.current?.close())}>Rechazar</button>
          <button type="button" className="boton boton-suave" onClick={() => rechazo.current?.close()}>Volver</button>
        </div>
      </Dialogo>
    </div>
  );
}
function PagoSinArchivo({ d }: { d: D }) {
  const { hacer, enviando, error } = useAccion();
  const dialogo = useDialogo();
  return (
    <>
      <button type="button" className="boton boton-azul" onClick={() => dialogo.current?.showModal()}>Ya me transfirió</button>
      <Dialogo referencia={dialogo} titulo="¿Entró la plata?">
        <p>Fijate en tu cuenta que hayan entrado <strong>{pesos(d.pedido.total ?? 0)}</strong>. Un comprobante se puede falsificar.</p>
        <Falla error={error} />
        <div className="mt-5 flex gap-2">
          <button type="button" className="boton boton-azul flex-1" disabled={enviando} onClick={() => hacer("aprobarPago", { id: d.pedido.id, sinComprobante: true }, "Pago aprobado")}>Sí, entró</button>
          <button type="button" className="boton boton-suave" onClick={() => dialogo.current?.close()}>Volver</button>
        </div>
      </Dialogo>
    </>
  );
}
function DiaDeEntrega({ d }: { d: D }) {
  const { hacer, enviando, error } = useAccion();
  const p = d.pedido;
  const poner = (fecha: string | null) => hacer("programarEntrega", { id: p.id, fecha, orden: p.entrega.orden }, "Día guardado");
  return (
    <fieldset disabled={enviando}>
      <legend className="mb-2 font-bold">¿Qué día se entrega?</legend>
      <div className="flex flex-wrap items-center gap-2">
        {([[d.hoy, "Hoy"], [sumarDias(d.hoy, 1), "Mañana"]] as const).map(([f, n]) => <button key={f} type="button" className="chip min-h-12" aria-pressed={p.entrega.fecha === f} onClick={() => poner(f)}>{n}</button>)}
        <input key={p.entrega.fecha} type="date" aria-label="Otro día" className="campo w-auto" min={d.hoy} defaultValue={p.entrega.fecha ?? ""} onChange={(e) => e.target.value >= d.hoy && poner(e.target.value)} />
      </div>
      <Falla error={error} />
    </fieldset>
  );
}

export function PedidoDetalle({ datos: d }: { datos: D }) {
  const p = d.pedido;
  const { hacer, enviando, error } = useAccion();
  const cancelar = useDialogo();
  const [motivo, setMotivo] = useState("");
  const enMarcha = ["pagado", "preparando", "no_entregado"].includes(p.estado);
  const aCobrar = p.pago.estado === "aprobado" ? null : p.total;
  return (
    <>
      <Cabeza volver={["/pedidos", "Volver a pedidos"]} titulo={p.contacto.nombre || p.numero} bajada={<>{p.numero}, desde {CANAL[p.canal]}, {fechaHora(p.creadoEl)} h</>}><Estado estado={p.estado} /></Cabeza>

      <section className="space-y-5 rounded-grande bg-blanco p-5 sm:p-8" aria-label="Qué sigue">
        {(p.estado === "a_confirmar" || p.estado === "vencido") && <Confirmar key={p.estado} d={d} />}
        {p.estado === "comprobante_enviado" && <Comprobante d={d} />}
        {p.estado === "esperando_pago" && <p className="text-medio">Falta que transfiera <strong>{pesos(p.total ?? 0)}</strong>.{p.venceEl && ` Se lo guardamos hasta el ${fechaHora(p.venceEl)} h.`}</p>}
        {enMarcha && p.entrega.tipo === "envio" && <DiaDeEntrega d={d} />}
        {p.pago.estado === "reintegro_pendiente" && <p className="rounded-medio bg-naranja-claro p-4 font-bold">Hay que devolverle {pesos(p.pago.monto ?? p.total ?? 0)}.</p>}
        <Falla error={error} />
        <div className="flex flex-wrap gap-2">
          {p.estado === "esperando_pago" && p.canal !== "web" && <PagoSinArchivo d={d} />}
          {p.estado === "pagado" && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("avanzarPedido", { id: p.id, a: "preparando" }, "Preparando")}>Empezar a preparar</button>}
          {(p.estado === "preparando" || p.estado === "no_entregado") && p.entrega.tipo === "envio" && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("avanzarPedido", { id: p.id, a: "en_reparto" }, "En camino")}>Sale a reparto</button>}
          {((p.estado === "preparando" && p.entrega.tipo !== "envio") || p.estado === "en_reparto") && <BotonEntregado key={p.id} id={p.id} aCobrar={aCobrar} />}
          {p.estado === "en_reparto" && <BotonNoEntregado id={p.id} />}
          {p.pago.estado === "reintegro_pendiente" && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("marcarReintegro", { id: p.id }, "Devolución anotada")}>Ya la devolví</button>}
          {d.mensaje && p.contacto.telefono && <a className="boton boton-borde" target="_blank" rel="noopener noreferrer" href={enlaceWa(p.contacto.telefono, d.mensaje)}><WhatsApp className="size-5" /> Avisar por WhatsApp</a>}
        </div>
      </section>

      <div className="mt-6 grid gap-x-12 lg:grid-cols-2">
        <Grupo titulo="Qué lleva">
          <ul className="space-y-2">
            {p.items.map((i) => <li key={`${i.productoId}${i.porKilo}`} className="flex justify-between gap-4"><span>{i.porKilo ? `${i.cantidad} kg sueltos de ${i.nombre}` : `${i.cantidad} × ${i.nombre} ${kg(i.contenidoKg)}`}</span><span className="numeros whitespace-nowrap">{i.precio === null ? "sin precio" : pesos(i.precio * i.cantidad)}</span></li>)}
          </ul>
          <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-1 border-t border-linea pt-4">
            <dt>Envío</dt><dd className="text-right">{p.envio === null ? "a cotizar" : p.envio === 0 ? "sin cargo" : pesos(p.envio)}</dd>
            <dt className="font-bold">Total</dt><dd className="precio text-right text-medio">{p.total === null ? "a cerrar" : pesos(p.total)}</dd>
            {d.gana !== null && <><dt className="text-gris">Ganancia</dt><dd className="numeros text-right text-gris">{pesos(d.gana)}</dd></>}
          </dl>
        </Grupo>
        <Grupo titulo="Entrega">
          <p className="text-medio">{p.entrega.tipo === "envio" ? `${p.entrega.direccion}, ${p.entrega.barrio}` : p.entrega.tipo === "retiro_local" ? "Retira en el local" : "Retira en la feria"}</p>
          {p.entrega.referencia && <p>{p.entrega.referencia}</p>}
          {p.entrega.franja && <p className="text-gris">{p.entrega.franja}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {p.entrega.tipo === "envio" && p.entrega.direccion && <a className="boton boton-suave" target="_blank" rel="noopener noreferrer" href={enlaceMapa(p.entrega.direccion, p.entrega.barrio)}><Mapa className="size-5" /> Abrir en Maps</a>}
            {p.contacto.telefono && <a className="boton boton-suave" target="_blank" rel="noopener noreferrer" href={enlaceWa(p.contacto.telefono)}><WhatsApp className="size-5" /> {telefonoLegible(p.contacto.telefono)}</a>}
            <BotonCopiar texto={d.seguimiento}>Copiar seguimiento</BotonCopiar>
          </div>
        </Grupo>
        <Grupo titulo="Qué pasó">
          <ol className="space-y-2">{p.historial.map((h, i) => <li key={i}><strong>{NOMBRE_ESTADO[h.estado]}</strong> <span className="text-gris">{fechaHora(h.fecha)}, {h.por}{h.nota && `. ${h.nota}`}</span></li>)}</ol>
          {p.pago.aprobadoPor && <p className="mt-3 text-gris">Pago aprobado por {p.pago.aprobadoPor}, {fechaHora(p.pago.aprobadoEl!)}{p.pago.cobradoEnEntrega && `. Cobrado en ${p.pago.cobradoEnEntrega.medio}: ${pesos(p.pago.cobradoEnEntrega.monto)}`}.</p>}
        </Grupo>
      </div>
      {!["entregado", "cancelado"].includes(p.estado) && (
        <>
          <button type="button" className="enlace min-h-12 text-rojo" onClick={() => cancelar.current?.showModal()}>Cancelar el pedido</button>
          <Dialogo referencia={cancelar} titulo="¿Cancelar el pedido?">
            <p>{p.pago.estado === "aprobado" ? "Ya está pago: va a quedar pendiente devolver la plata." : "La mercadería apartada vuelve a estar disponible."}</p>
            <div className="my-4"><Campo etiqueta="Motivo" opcional value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>
            <Falla error={error} />
            <div className="flex gap-2"><button type="button" className="boton boton-rojo flex-1" disabled={enviando} onClick={() => hacer("cancelarPedido", { id: p.id, motivo }, () => cancelar.current?.close())}>Sí, cancelar</button><button type="button" className="boton boton-suave" onClick={() => cancelar.current?.close()}>Volver</button></div>
          </Dialogo>
        </>
      )}
    </>
  );
}
