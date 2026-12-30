"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fechaCorta, pesos, porcentaje } from "@/lib/dominio/formato";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Grupo, usePanel, Vacio } from "../contexto";

type D = DatosDe<"numeros">;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const corto = (c: string) => (c.length === 7 ? MESES[Number(c.slice(5)) - 1] : `${Number(c.slice(8))}/${Number(c.slice(5, 7))}`);
const largo = (c: string) => (c.length === 7 ? `${MESES[Number(c.slice(5)) - 1]} de ${c.slice(0, 4)}` : `semana del ${fechaCorta(c)}`);

/** Una sola serie por gráfico: el título dice qué es y arriba se lee la barra elegida. */
function Barras({ titulo, periodos, campo }: { titulo: string; periodos: D["periodos"]; campo: "ventas" | "ganancia" }) {
  const [i, setI] = useState(periodos.length - 1);
  const maximo = Math.max(1, ...periodos.map((p) => p[campo]));
  const p = periodos[i];
  return (
    <section aria-label={titulo}>
      <h2 className="text-medio">{titulo}</h2>
      <p className="mt-1" aria-live="polite"><span className="precio text-grande">{pesos(p[campo])}</span> <span className="text-gris">{largo(p.clave)}{i === periodos.length - 1 && ", hasta hoy"}</span></p>
      <div className="mt-4 flex h-44 items-stretch border-b border-borde">
        {periodos.map((x, n) => (
          <button key={x.clave} type="button" aria-pressed={n === i} aria-label={`${largo(x.clave)}: ${pesos(x[campo])}`} className="group flex flex-1 items-end justify-center px-1" onClick={() => setI(n)} onPointerEnter={() => setI(n)} onFocus={() => setI(n)}>
            <span className={`w-full max-w-8 rounded-t-[4px] ${n === i ? "bg-azul" : "bg-niebla"}`} style={{ height: `${Math.max(0, x[campo]) === 0 ? 0 : Math.max(2, (x[campo] / maximo) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="flex text-chico text-gris" aria-hidden="true">{periodos.map((x) => <span key={x.clave} className="flex-1 pt-1.5 text-center">{corto(x.clave)}</span>)}</div>
    </section>
  );
}
function Ranking({ filas }: { filas: { nombre: string; valor: number; detalle: string }[] }) {
  const maximo = Math.max(1, ...filas.map((f) => f.valor));
  return (
    <ul className="space-y-3">
      {filas.map((f) => (
        <li key={f.nombre}>
          <p className="flex justify-between gap-3"><span>{f.nombre} <span className="text-gris">{f.detalle}</span></span><strong className="precio whitespace-nowrap">{pesos(f.valor)}</strong></p>
          <span className="mt-1 block h-2 rounded-r-[4px] bg-azul" style={{ width: `${(f.valor / maximo) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}
export function Numeros({ datos: d }: { datos: D }) {
  const router = useRouter();
  const { base } = usePanel();
  const hay = d.periodos.some((p) => p.pedidos > 0);
  const actual = d.periodos.at(-1)!;
  return (
    <>
      <Cabeza titulo="Números" bajada="Se cuentan los pedidos entregados.">
        {([["semana", "Por semana"], ["mes", "Por mes"]] as const).map(([v, n]) => <button key={v} type="button" className="chip min-h-12" aria-pressed={d.por === v} onClick={() => router.push(`${base}/numeros?por=${v}`)}>{n}</button>)}
      </Cabeza>
      {!hay ? <Vacio>Todavía no hay pedidos entregados en este tiempo. Cuando marques el primero, aparece acá.</Vacio> : (
        <>
          <dl className="mb-10 grid grid-cols-2 gap-6">
            <div><dt>Entregados {d.por === "mes" ? "este mes" : "esta semana"}</dt><dd className="precio text-seccion">{actual.pedidos}</dd></div>
            <div><dt>Vuelven a comprar</dt><dd className="precio text-seccion">{d.vuelven.total === 0 ? "Sin datos" : porcentaje(d.vuelven.vuelven / d.vuelven.total)}</dd><dd className="text-gris">{d.vuelven.total === 0 ? "Hacen falta clientes con más de 60 días" : `${d.vuelven.vuelven} de ${d.vuelven.total}, dentro de los 60 días`}</dd></div>
          </dl>
          <div key={d.por} className="grid gap-10 rounded-grande bg-blanco p-5 sm:p-8 lg:grid-cols-2"><Barras titulo="Ventas" periodos={d.periodos} campo="ventas" /><Barras titulo="Ganancia" periodos={d.periodos} campo="ganancia" /></div>
          {d.sinCosto > 0 && <p className="mt-3 text-gris">{d.sinCosto === 1 ? "Un pedido tiene" : `${d.sinCosto} pedidos tienen`} productos sin costo cargado: {d.sinCosto === 1 ? "suma" : "suman"} en ventas, pero no en ganancia.</p>}
          <details className="mt-4"><summary className="enlace min-h-12 py-3">Ver en tabla</summary>
            <table className="w-full"><thead><tr className="text-left text-chico text-gris"><th className="font-normal">Período</th><th className="text-right font-normal">Pedidos</th><th className="text-right font-normal">Ventas</th><th className="text-right font-normal">Ganancia</th></tr></thead>
              <tbody className="numeros divide-y divide-linea">{d.periodos.map((p) => <tr key={p.clave}><td className="py-2">{largo(p.clave)}</td><td className="text-right">{p.pedidos}</td><td className="text-right">{pesos(p.ventas)}</td><td className="text-right">{pesos(p.ganancia)}</td></tr>)}</tbody></table>
          </details>
          <div className="mt-8 grid gap-x-12 lg:grid-cols-2">
            <Grupo titulo="Lo que más se vende" bajada={d.por === "mes" ? "Últimos 6 meses" : "Últimas 8 semanas"}><Ranking filas={d.productos.map((p) => ({ nombre: p.nombre, valor: p.ventas, detalle: `${p.unidades} ${p.unidades === 1 ? "vendido" : "vendidos"}` }))} /></Grupo>
            <Grupo titulo="Por zona" bajada="En el mismo tiempo"><Ranking filas={d.zonas.map((z) => ({ nombre: z.nombre, valor: z.ventas, detalle: `${z.pedidos} ${z.pedidos === 1 ? "pedido" : "pedidos"}` }))} /></Grupo>
          </div>
        </>
      )}
    </>
  );
}
