"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Buscar, Cerrar, WhatsApp } from "@/componentes/Iconos";
import { buscar } from "@/lib/dominio/busqueda";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import type { ProductoPublico } from "@/lib/servicios/publico";
import { TarjetaProducto } from "./TarjetaProducto";

const TAMANOS = [
  ["chico", "Hasta 5 kg", (k: number) => k <= 5],
  ["mediano", "De 6 a 10 kg", (k: number) => k > 5 && k <= 10],
  ["grande", "Más de 10 kg", (k: number) => k > 10],
] as const;
const TIPOS = [["", "Todos"], ["perro", "Perro"], ["gato", "Gato"], ["piedras", "Piedras"]] as const;
const CLAVES = ["para", "etapa", "marca", "tamano", "disponible", "buscar"] as const;
type Filtros = Record<(typeof CLAVES)[number], string>;

function filtrar(productos: ProductoPublico[], f: Filtros) {
  const base = productos.filter(
    (p) =>
      (!f.para || (f.para === "piedras" ? p.categoria === "piedras" : p.categoria === "alimento" && p.especie === f.para)) &&
      (!f.etapa || p.etapa === f.etapa) &&
      (!f.marca || p.marca === f.marca) &&
      (!f.tamano || TAMANOS.find(([id]) => id === f.tamano)?.[2](p.contenidoKg)) &&
      (!f.disponible || p.disponibilidad === f.disponible),
  );
  return f.buscar ? buscar(base, f.buscar) : base;
}

export function CatalogoConFiltros({ productos, whatsapp }: { productos: ProductoPublico[]; whatsapp: string }) {
  const params = useSearchParams();
  const ruta = usePathname();
  const f = Object.fromEntries(CLAVES.map((k) => [k, params.get(k) ?? ""])) as Filtros;
  const [texto, setTexto] = useState(f.buscar);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);

  function cambiar(cambios: Partial<Filtros>) {
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(cambios)) if (v) p.set(k, v); else p.delete(k);
    // Sin pasar por el servidor: los productos ya están en la página.
    window.history.replaceState(null, "", p.size ? `${ruta}?${p}` : ruta);
  }
  function limpiar() {
    setTexto("");
    window.history.replaceState(null, "", ruta);
  }
  const lista = filtrar(productos, f);
  const marcas = [...new Set(productos.flatMap((p) => p.marca ?? []))].sort((a, b) => a.localeCompare(b, "es"));
  const selectores = [
    ["marca", "Marca", marcas.map((m) => [m, m] as const)],
    ["etapa", "Etapa", ([["cachorro", "Cachorro"], ["adulto", "Adulto"], ["senior", "Senior"]] as const).filter(([e]) => productos.some((p) => p.etapa === e))],
    ["tamano", "Tamaño", TAMANOS.map(([id, n]) => [id, n] as const)],
    ["disponible", "Disponibilidad", [["en_stock", "En stock"], ["por_pedido", "Por pedido"], ["consultar", "Consultar"]] as const],
  ] as const;

  return (
    <div className="contenedor pb-24">
      <div className="space-y-4 pb-8">
        <label className="relative block max-w-texto">
          <span className="sr-only">Buscar por marca o producto</span>
          <Buscar className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gris" />
          <input
            type="search" className="campo rounded-full pl-12" placeholder="Buscá una marca, por ejemplo Pedigree" value={texto} autoComplete="off" enterKeyHint="search"
            onChange={(e) => {
              const v = e.target.value;
              setTexto(v);
              clearTimeout(espera.current);
              espera.current = setTimeout(() => cambiar({ buscar: v.trim() }), 200);
            }}
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Para quién es">
          {TIPOS.map(([v, n]) => (
            <button key={v} type="button" className="chip" aria-pressed={f.para === v} onClick={() => cambiar({ para: v })}>{n}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:max-w-panel lg:grid-cols-4">
          {selectores.map(([clave, nombre, opciones]) => (
            <label key={clave} className="text-chico font-bold">
              {nombre}
              <select className="campo mt-1 text-base font-normal" value={f[clave]} onChange={(e) => cambiar({ [clave]: e.target.value })}>
                <option value="">{clave === "marca" || clave === "disponible" ? "Todas" : "Todos"}</option>
                {opciones.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="flex min-h-11 items-center gap-4">
          <p role="status" className="text-gris">{lista.length === 1 ? "1 producto" : `${lista.length} productos`}</p>
          {CLAVES.some((k) => f[k]) && (
            <button type="button" className="enlace inline-flex min-h-11 items-center gap-1" onClick={limpiar}><Cerrar className="size-4" /> Quitar filtros</button>
          )}
        </div>
      </div>
      {lista.length > 0 && <h2 className="sr-only">Resultados</h2>}
      {lista.length ? (
        <ul className="grid grid-cols-1 gap-3 min-[26rem]:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {lista.map((p) => <li key={p.id}><TarjetaProducto producto={p} /></li>)}
        </ul>
      ) : (
        <div className="max-w-texto rounded-grande bg-blanco p-6 sm:p-8">
          <h2 className="text-grande">No lo tenemos en la lista, pero lo conseguimos</h2>
          <p className="mt-2">Trabajamos todas las marcas. Decinos cuál buscás y te pasamos el precio.</p>
          <a className="boton boton-azul mt-5" href={enlaceWa(whatsapp, `Hola, estoy buscando ${f.buscar || f.marca || "un producto"} y no lo vi en la página. ¿Lo consiguen?`)}>
            <WhatsApp className="size-5" /> Preguntar por WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
