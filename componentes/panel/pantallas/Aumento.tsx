"use client";
import { useState } from "react";
import { Campo, Casilla, leerDecimal, Selector } from "@/componentes/ui/Campo";
import { ganancia } from "@/lib/dominio/calculos";
import { fechaHora, kg, pesos, porcentaje } from "@/lib/dominio/formato";
import type { DatosDe } from "@/lib/panel/vistas";
import { planAumento } from "@/lib/servicios/productos";
import { Cabeza, Enlace, Falla, useAccion, Vacio } from "../contexto";

export function Aumento({ datos: d }: { datos: DatosDe<"aumento"> }) {
  const { hacer, enviando, error } = useAccion();
  const marcas = [...new Set(d.productos.map((p) => p.marca!))].sort((a, b) => a.localeCompare(b, "es"));
  const [marca, setMarca] = useState("");
  const [porc, setPorc] = useState("");
  const [conCosto, setConCosto] = useState(true);
  const [hecho, setHecho] = useState<{ loteId: string; cantidad: number; marca: string } | null>(null);
  const porcentajeN = leerDecimal(porc);
  const plan = marca && porcentajeN ? planAumento(d.productos, new Map(d.productos.flatMap((p) => (p.costo ? [[p.id, p.costo] as const] : []))), { marca, porcentaje: porcentajeN, redondeo: d.redondeo, conCosto }) : [];
  if (hecho) {
    return (
      <>
        <Cabeza volver={["/productos", "Volver a productos"]} titulo="Listo" bajada={`Cambiaron ${hecho.cantidad} ${hecho.cantidad === 1 ? "precio" : "precios"} de ${hecho.marca}. La página ya muestra los nuevos.`} />
        <Falla error={error} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="boton boton-azul" onClick={() => { setHecho(null); setMarca(""); setPorc(""); }}>Aumentar otra marca</button>
          <Enlace a="/productos/lista" className="boton boton-suave">Mandar la lista nueva</Enlace>
          <button type="button" className="boton boton-rojo" disabled={enviando} onClick={() => hacer("deshacerAumento", { loteId: hecho.loteId }, () => setHecho(null))}>Deshacer</button>
        </div>
      </>
    );
  }
  return (
    <>
      <Cabeza volver={["/productos", "Volver a productos"]} titulo="Aumentar una marca" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Selector etiqueta="Marca" value={marca} onChange={(e) => setMarca(e.target.value)}><option value="">Elegí una marca</option>{marcas.map((m) => <option key={m}>{m}</option>)}</Selector>
        <Campo etiqueta="¿Cuánto por ciento?" inputMode="decimal" placeholder="8" value={porc} onChange={(e) => setPorc(e.target.value)} ayuda={<>Redondea a {pesos(d.redondeo)}. Se cambia en <Enlace a="/ajustes#pedidos" className="enlace">Ajustes</Enlace>.</>} />
      </div>
      <Casilla checked={conCosto} onChange={(e) => setConCosto(e.target.checked)}>El proveedor me aumentó lo mismo (sube también el costo)</Casilla>
      {plan.length > 0 && (
        <section className="mt-6 rounded-grande bg-blanco p-5" aria-label="Antes y después">
          <table className="w-full">
            <thead><tr className="text-left text-chico text-gris"><th className="pb-2 font-normal">Producto</th><th className="pb-2 text-right font-normal">Antes</th><th className="pb-2 text-right font-normal">Después</th></tr></thead>
            <tbody className="divide-y divide-linea border-t border-linea">
              {plan.map((r) => {
                const g = ganancia(r.despues, r.costoDespues);
                return (
                  <tr key={r.id} className="align-top">
                    <td className="py-3 pr-2"><strong>{r.nombre} {kg(r.contenidoKg)}</strong>{g && <span className={`block text-chico ${g.pesos <= 0 ? "font-bold text-rojo" : "text-gris"}`}>Ganás {pesos(g.pesos)} ({porcentaje(g.fraccion)})</span>}</td>
                    <td className="numeros whitespace-nowrap py-3 text-right text-gris">{pesos(r.antes)}</td>
                    <td className="precio whitespace-nowrap py-3 pl-3 text-right">{pesos(r.despues)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="mt-4 space-y-3">
            <Falla error={error} />
            <button type="button" className="boton boton-azul w-full sm:w-auto" disabled={enviando} onClick={() => hacer("aplicarAumento", { marca, porcentaje: porcentajeN!, conCosto, vistos: Object.fromEntries(plan.map((r) => [r.id, r.antes])) }, (r) => setHecho({ ...r, marca }))}>{enviando ? "Aplicando…" : `Aplicar a ${plan.length} ${plan.length === 1 ? "producto" : "productos"}`}</button>
          </div>
        </section>
      )}
    </>
  );
}

export function Historial({ datos: { cambios } }: { datos: DatosDe<"historial"> }) {
  const { hacer, enviando, error, } = useAccion();
  const grupos: { clave: string; cambios: typeof cambios }[] = [];
  for (const c of cambios) {
    const clave = c.loteId ?? c.id;
    const g = grupos.find((x) => x.clave === clave);
    if (g) g.cambios.push(c);
    else grupos.push({ clave, cambios: [c] });
  }
  const ultimo = grupos.find((g) => g.cambios[0].loteId && !g.cambios[0].deshecho)?.clave;
  return (
    <>
      <Cabeza volver={["/productos", "Volver a productos"]} titulo="Cambios de precio" />
      <Falla error={error} />
      {grupos.length === 0 ? <Vacio>Todavía no cambiaste ningún precio.</Vacio> : (
        <ul className="divide-y divide-linea rounded-grande bg-blanco px-5">
          {grupos.map(({ clave, cambios: cs }) => (
            <li key={clave} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-medio">{cs[0].loteId ? cs[0].descripcion : cs[0].nombre}{cs[0].deshecho && " (deshecho)"}</h2><p className="text-gris">{fechaHora(cs[0].fecha)}, {cs[0].usuario}</p></div>
                {clave === ultimo && <button type="button" className="boton boton-rojo" disabled={enviando} onClick={() => hacer("deshacerAumento", { loteId: clave }, "Aumento deshecho")}>Deshacer</button>}
              </div>
              <ul className="mt-2 space-y-1">{cs.map((c) => <li key={c.id} className="flex justify-between gap-3"><span>{c.nombre}</span><span className="numeros whitespace-nowrap">{c.antes === null ? "sin precio" : pesos(c.antes)} → <strong>{c.despues === null ? "sin precio" : pesos(c.despues)}</strong></span></li>)}</ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
