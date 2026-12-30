"use client";
import { useRouter } from "next/navigation";
import { Mapa, WhatsApp } from "@/componentes/Iconos";
import { capitalizar, fechaCorta, fechaLarga, kg, pesos, sumarDias } from "@/lib/dominio/formato";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import type { DatosDe, EntregaReparto } from "@/lib/panel/vistas";
import { Cabeza, Falla, Grupo, useAccion, usePanel, Vacio } from "../contexto";
import { BotonEntregado, BotonNoEntregado } from "./Cobro";
import { enlaceMapa } from "./PedidoDetalle";
import { Estado } from "./Pedidos";

function Entrega({ e, mover, enviando: moviendo }: { e: EntregaReparto; mover: ((paso: -1 | 1) => void) | null; enviando: boolean }) {
  const { hacer, enviando, error } = useAccion();
  const { rol } = usePanel();
  const puedeSalir = e.estado === "preparando" || e.estado === "no_entregado";
  return (
    <li className="rounded-grande bg-blanco p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><Estado estado={e.estado} /><span className="text-chico text-gris">{e.numero}</span></div>
      <h3 className="mt-2 text-grande">{e.direccion || e.barrio}</h3>
      <p>{e.nombre}{e.referencia && `. ${e.referencia}`}{e.franja && e.franja !== "Cualquier horario" && `. ${e.franja}`}</p>
      <ul className="mt-3 border-y border-linea py-3">{e.items.map((i, n) => <li key={n}><strong>{i.cantidad}{i.porKilo ? " kg de" : " ×"}</strong> {i.nombre} {!i.porKilo && kg(i.contenidoKg)}</li>)}</ul>
      <p className="my-3 text-medio">{e.aCobrar === null ? (e.cobrado ? <>Cobrado: <strong className="precio">{pesos(e.cobrado.monto)}</strong> en {e.cobrado.medio}</> : <strong>Ya está pago</strong>) : <>A cobrar: <strong className="precio">{pesos(e.aCobrar)}</strong></>}</p>
      <div className="flex flex-wrap gap-2">
        {puedeSalir && <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("avanzarPedido", { id: e.id, a: "en_reparto" }, "En camino")}>Voy en camino</button>}
        {e.estado === "pagado" && (rol === "dueno" ? <button type="button" className="boton boton-azul" disabled={enviando} onClick={() => hacer("avanzarPedido", { id: e.id, a: "preparando" }, "Preparando")}>Preparar</button> : <p className="text-gris">Todavía lo están preparando.</p>)}
        {e.estado === "en_reparto" && <><BotonEntregado id={e.id} aCobrar={e.aCobrar} /><BotonNoEntregado id={e.id} /></>}
        {e.direccion && <a className="boton boton-suave" target="_blank" rel="noopener noreferrer" href={enlaceMapa(e.direccion, e.barrio)}><Mapa className="size-5" /> Abrir en Maps</a>}
        {e.telefono && <a className="boton boton-suave" target="_blank" rel="noopener noreferrer" href={enlaceWa(e.telefono, e.mensaje ?? undefined)}><WhatsApp className="size-5" /> {e.mensaje ? "Avisar" : "Escribir"}</a>}
      </div>
      <Falla error={error} />
      {mover && e.estado !== "entregado" && (
        <div className="mt-2 flex gap-4"><button type="button" className="enlace min-h-12" disabled={moviendo} aria-label={`Subir ${e.numero}`} onClick={() => mover(-1)}>Subir</button><button type="button" className="enlace min-h-12" disabled={moviendo} aria-label={`Bajar ${e.numero}`} onClick={() => mover(1)}>Bajar</button></div>
      )}
    </li>
  );
}

export function PantallaReparto({ datos: d }: { datos: DatosDe<"reparto"> }) {
  const router = useRouter();
  const { rol, base } = usePanel();
  const { hacer, enviando, error } = useAccion();
  const zonas = [...new Set(d.entregas.map((e) => e.barrio || "Sin barrio"))].map((z) => ({ zona: z, entregas: d.entregas.filter((e) => (e.barrio || "Sin barrio") === z) }));
  const cobrado = (m: string) => d.entregas.reduce((s, e) => s + (e.cobrado?.medio === m ? e.cobrado.monto : 0), 0);
  const hechas = d.entregas.filter((e) => e.estado === "entregado").length;
  const mover = (i: string, paso: -1 | 1, grupo: EntregaReparto[]) => {
    const n = grupo.findIndex((e) => e.id === i);
    const otro = grupo[n + paso];
    if (!otro) return;
    const ids = zonas.flatMap((z) => z.entregas.map((e) => e.id));
    const [a, b] = [ids.indexOf(i), ids.indexOf(otro.id)];
    [ids[a], ids[b]] = [ids[b], ids[a]];
    hacer("ordenarReparto", { ids }, "Orden guardado");
  };
  return (
    <>
      <Cabeza titulo="Reparto" bajada={`${capitalizar(fechaLarga(d.fecha))}${d.entregas.length ? `. ${hechas} de ${d.entregas.length} entregados` : ""}`}>
        {rol === "dueno" && [0, 1].map((n) => { const f = sumarDias(d.hoy, n); return <button key={n} type="button" className="chip min-h-12" aria-pressed={d.fecha === f} onClick={() => router.push(`${base}/reparto${n ? `?dia=${f}` : ""}`)}>{n ? "Mañana" : "Hoy"}</button>; })}
      </Cabeza>
      <Falla error={error} />
      {d.entregas.length === 0 && <Vacio>{d.fecha === d.hoy ? "No hay entregas para hoy." : `No hay entregas para el ${fechaCorta(d.fecha)}.`}</Vacio>}
      <div className="space-y-8">
        {zonas.map(({ zona, entregas }) => (
          <section key={zona}>
            <h2 className="mb-3 text-medio">{zona} <span className="text-gris">({entregas.length})</span></h2>
            <ul className="grid gap-3">{entregas.map((e) => <Entrega key={e.id} e={e} enviando={enviando} mover={rol === "dueno" && entregas.length > 1 ? (paso) => mover(e.id, paso, entregas) : null} />)}</ul>
          </section>
        ))}
      </div>
      {hechas > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-4 rounded-grande bg-tinta p-6 text-blanco" aria-label="Cobrado en el reparto">
          <p><span className="precio block text-grande">{pesos(cobrado("efectivo"))}</span>en efectivo</p>
          <p><span className="precio block text-grande">{pesos(cobrado("transferencia"))}</span>por transferencia</p>
        </div>
      )}
      {d.sinDia.length > 0 && (
        <Grupo titulo="Sin día asignado">
          <ul className="divide-y divide-linea">
            {d.sinDia.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-3"><span><strong>{p.nombre}</strong>, {p.barrio}</span><button type="button" className="boton boton-suave" disabled={enviando} onClick={() => hacer("programarEntrega", { id: p.id, fecha: d.fecha, orden: 0 }, "Agregado al reparto")}>{d.fecha === d.hoy ? "Va hoy" : "Va ese día"}</button></li>)}
          </ul>
        </Grupo>
      )}
    </>
  );
}
