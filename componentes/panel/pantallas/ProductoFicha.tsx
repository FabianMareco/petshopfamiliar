"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Campo, Casilla, leerDecimal, leerMonto, Selector } from "@/componentes/ui/Campo";
import { costoPorUnidad, ganancia } from "@/lib/dominio/calculos";
import { fechaHora, pesos, porcentaje } from "@/lib/dominio/formato";
import type { Disponibilidad, Especie, Etapa } from "@/lib/dominio/tipos";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Falla, Grupo, useAccion, usePanel } from "../contexto";
import { SubirFoto } from "../SubirFoto";
import { Opciones } from "./NuevoPedido";

const txt = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
export function ProductoFicha({ datos: { producto: p, costo: c, historial, kiloHabilitado } }: { datos: DatosDe<"producto"> }) {
  const router = useRouter();
  const { base, avisar } = usePanel();
  const { hacer, enviando, error, campos } = useAccion();
  const [f, setF] = useState({
    nombre: p?.nombre ?? "", marca: p?.marca ?? "", categoria: p?.categoria ?? ("alimento" as const), especie: p?.especie ?? "", etapa: p?.etapa ?? "",
    contenidoKg: txt(p?.contenidoKg), precio: txt(p?.precio), costoBulto: txt(c?.costoBulto), unidades: txt(c?.unidadesPorBulto ?? 1), precioKilo: txt(c?.precioKilo), proveedor: c?.proveedor ?? "",
    stock: txt(p?.stock), stockMinimo: txt(p?.stockMinimo), disponibilidad: p?.disponibilidad ?? "consultar", imagen: p?.imagen ?? null, publicado: p?.publicado ?? true, notaInterna: p?.notaInterna ?? "",
  });
  const poner = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const precio = leerMonto(f.precio);
  const bulto = leerMonto(f.costoBulto);
  const unidades = Math.max(1, leerMonto(f.unidades) ?? 1);
  const unidad = bulto === null ? null : costoPorUnidad(bulto, unidades);
  const g = ganancia(precio, unidad);
  return (
    <>
      <Cabeza volver={["/productos", "Volver a productos"]} titulo={p?.nombre ?? "Agregar producto"} />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          hacer("guardarProducto", {
            id: p?.id ?? null, nombre: f.nombre, marca: f.marca || null, categoria: f.categoria, especie: (f.especie || null) as Especie | null, etapa: (f.etapa || null) as Etapa | null,
            contenidoKg: leerDecimal(f.contenidoKg) ?? 0, precio, costoBulto: bulto, unidadesPorBulto: unidades, precioKilo: leerMonto(f.precioKilo), proveedor: f.proveedor || null,
            stock: leerMonto(f.stock), stockMinimo: leerMonto(f.stockMinimo), disponibilidad: f.disponibilidad as Disponibilidad, imagen: f.imagen, publicado: f.publicado, notaInterna: f.notaInterna || null,
          }, () => { avisar("Producto guardado"); router.push(`${base}/productos`); });
        }}
      >
        <Grupo titulo="Precio">
          <div className="grid gap-5 sm:grid-cols-3">
            <Campo etiqueta="Costo del bulto" inputMode="numeric" value={f.costoBulto} onChange={poner("costoBulto")} error={campos.costoBulto} />
            <Campo etiqueta="Unidades por bulto" ayuda="Las piedras vienen de a 6" inputMode="numeric" value={f.unidades} onChange={poner("unidades")} />
            <Campo etiqueta="Precio de venta" ayuda="Vacío: «Consultar precio»" inputMode="numeric" value={f.precio} onChange={poner("precio")} error={campos.precio} />
          </div>
          <p className="mt-4 text-medio" role="status">{unidad !== null && <>Cada una te cuesta <strong className="precio">{pesos(unidad)}</strong>. </>}{g && <span className={g.pesos <= 0 ? "text-rojo" : ""}>Ganás <strong className="precio">{pesos(g.pesos)}</strong> ({porcentaje(g.fraccion)}).</span>}</p>
        </Grupo>
        <Grupo titulo="Producto">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo etiqueta="Nombre" value={f.nombre} onChange={poner("nombre")} error={campos.nombre} />
            <Campo etiqueta="Marca" opcional value={f.marca} onChange={poner("marca")} />
            <Campo etiqueta="Kilos del envase" inputMode="decimal" value={f.contenidoKg} onChange={poner("contenidoKg")} error={campos.contenidoKg} />
            <Opciones titulo="Tipo" nombre="categoria" valor={f.categoria} cambiar={(categoria) => setF({ ...f, categoria })} opciones={[["alimento", "Alimento"], ["piedras", "Piedras"]]} />
            <Opciones titulo="¿Para quién?" nombre="especie" valor={f.especie} cambiar={(especie) => setF({ ...f, especie })} opciones={[["perro", "Perro"], ["gato", "Gato"], ["", "No sé"]]} />
            <Selector etiqueta="Etapa" value={f.etapa} onChange={poner("etapa")}><option value="">Sin aclarar</option><option value="cachorro">Cachorro</option><option value="adulto">Adulto</option><option value="senior">Senior</option></Selector>
          </div>
          <div className="mt-5"><SubirFoto etiqueta="Foto" valor={f.imagen} cambiar={(imagen) => setF({ ...f, imagen })} ayuda="Sacala ustedes, con la bolsa entera. Sin foto se ve la bolsa dibujada." /></div>
        </Grupo>
        <Grupo titulo="Stock">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo etiqueta="Quedan" opcional inputMode="numeric" value={f.stock} onChange={poner("stock")} />
            <Campo etiqueta="Avisar cuando queden" opcional inputMode="numeric" value={f.stockMinimo} onChange={poner("stockMinimo")} />
            {f.stock === "" && <Selector etiqueta="Mientras no cargues cantidades" value={f.disponibilidad} onChange={poner("disponibilidad")}><option value="consultar">Consultar disponibilidad</option><option value="por_pedido">Lo conseguimos por pedido</option></Selector>}
          </div>
        </Grupo>
        <Grupo titulo="Solo para ustedes" bajada={kiloHabilitado ? undefined : "El precio por kilo no se ve en la página mientras no carguen el permiso de SENASA."}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo etiqueta="Precio por kilo" opcional inputMode="numeric" value={f.precioKilo} onChange={poner("precioKilo")} ayuda={bulto === null ? "Para guardarlo, cargá también el costo" : undefined} />
            <Campo etiqueta="Proveedor" opcional value={f.proveedor} onChange={poner("proveedor")} />
            <Campo etiqueta="Nota" opcional value={f.notaInterna} onChange={poner("notaInterna")} />
          </div>
          <div className="mt-3"><Casilla checked={f.publicado} onChange={(e) => setF({ ...f, publicado: e.target.checked })}>Mostrar en la página</Casilla></div>
        </Grupo>
        <div className="sticky bottom-20 z-10 -mx-5 space-y-3 bg-nube px-5 py-4 lg:bottom-0">
          <Falla error={error} />
          <button className="boton boton-azul w-full sm:w-auto" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button>
        </div>
      </form>
      {historial.length > 0 && (
        <Grupo titulo="Cambios de precio">
          <ul className="space-y-2">{historial.map((h) => <li key={h.id}><strong className="precio">{h.antes === null ? "sin precio" : pesos(h.antes)} → {h.despues === null ? "sin precio" : pesos(h.despues)}</strong> <span className="text-gris">{fechaHora(h.fecha)}, {h.usuario}. {h.descripcion}{h.deshecho && " (deshecho)"}</span></li>)}</ul>
        </Grupo>
      )}
    </>
  );
}
