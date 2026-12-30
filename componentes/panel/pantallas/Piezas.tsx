"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bolsa } from "@/componentes/Bolsa";
import { Bajar, Subir } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { AreaTexto, Casilla, Selector } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { aArchivo, compartir, descargar } from "@/lib/cliente/lienzo";
import { bolsaAImagen, cargarImagen, cuandoEsFeria, dibujarPieza, MEDIDAS, type DatosPieza, type Formato } from "@/lib/cliente/piezas";
import { capitalizar, diaDeSemana, fechaCorta, fechaLarga, fechaLocal, hora, kg, pesos } from "@/lib/dominio/formato";
import { TEXTOS_PIEZAS } from "@/lib/dominio/predeterminados";
import type { PlantillaPieza } from "@/lib/dominio/tipos";
import { rellenar, telefonoLegible } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza, Falla, Grupo, useAccion, usePanel } from "../contexto";
import { Opciones } from "./NuevoPedido";

const PLANTILLAS: [PlantillaPieza, string][] = [["oferta", "Oferta"], ["feria", "Feria"], ["llego", "Llegó mercadería"], ["encargo", "Por pedido"], ["horarios", "Horarios"], ["envio", "Envío sin cargo"]];
/** Día de la semana (0 = domingo), pieza sugerida. */
const CALENDARIO: [number, string, string, PlantillaPieza, Formato][] = [
  [1, "Lunes", "Un producto con su precio", "oferta", "publicacion"],
  [3, "Miércoles", "Las zonas con envío sin cargo", "envio", "publicacion"],
  [5, "Viernes", "La feria del sábado", "feria", "publicacion"],
  [6, "Sábado", "Historia desde la feria", "feria", "historia"],
];

export function Piezas({ datos: d, params }: { datos: DatosDe<"piezas">; params: Record<string, string | undefined> }) {
  const { subirFoto } = usePanel();
  const { hacer, enviando, error } = useAccion();
  const subida = useEnvio<string>();
  const conPrecio = d.productos.find((p) => p.precio !== null) ?? d.productos[0];
  const [plantilla, setPlantilla] = useState<PlantillaPieza>(PLANTILLAS.find(([p]) => p === params.plantilla)?.[0] ?? "oferta");
  const [formato, setFormato] = useState<Formato>("historia");
  const [productoId, setProducto] = useState(conPrecio?.id ?? "");
  const [llegaron, setLlegaron] = useState<string[]>([]);
  const [claveFeria, setFeria] = useState(d.ferias.find((f) => f.clave === params.feria)?.clave ?? d.ferias[0]?.clave ?? "");
  const [propio, setPropio] = useState<{ de: string; texto: string } | null>(null);
  const [enPortada, setEnPortada] = useState(false);
  const [falla, setFalla] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const muestra = useRef<HTMLDivElement>(null);

  const producto = d.productos.find((p) => p.id === productoId) ?? null;
  const feria = d.ferias.find((f) => f.clave === claveFeria) ?? null;
  const pieza = useMemo<DatosPieza>(() => ({
    plantilla, hoy: d.hoy, whatsapp: telefonoLegible(d.sitio.whatsapp), instagram: d.sitio.instagram, producto, feria, horarios: d.sitio.horarios,
    llegaron: d.productos.filter((p) => llegaron.includes(p.id)).slice(0, 5),
    zonas: d.sitio.zonas.filter((z) => z.modo === "sin_cargo").map((z) => z.barrio),
  }), [plantilla, d, producto, feria, llegaron]);
  const falta = (plantilla === "oferta" && !producto) ? "Cargá un producto para armar la oferta." : plantilla === "feria" && !feria ? "No hay ferias en las próximas cuatro semanas. Cargá una en Ferias." : plantilla === "llego" && pieza.llegaron.length === 0 ? "Elegí qué llegó." : "";

  const sugerido = rellenar(d.sitio.textos[plantilla]?.trim() || TEXTOS_PIEZAS[plantilla], {
    producto: producto ? `${producto.nombre} ${kg(producto.contenidoKg)}` : "", precio: producto?.precio ? pesos(producto.precio) : "consultar",
    cuando: feria ? cuandoEsFeria(feria.fecha, d.hoy) : "", lugar: feria?.lugar ?? "", desde: hora(feria?.desde ?? ""), hasta: hora(feria?.hasta ?? ""),
    productos: pieza.llegaron.map((p) => `${p.nombre} ${kg(p.contenidoKg)}`).join(", "), horarios: d.sitio.horarios.map((h) => `${h.dias.toLowerCase()} de ${hora(h.desde)} a ${hora(h.hasta)} h`).join("; "),
    zonas: pieza.zonas.join(", "), whatsapp: pieza.whatsapp, pagina: d.sitio.pagina,
  });
  // Lo escrito a mano vale mientras no cambien los datos: un precio viejo en el texto sería peor.
  const texto = propio?.de === sugerido ? propio.texto : sugerido;
  const titulo = plantilla === "oferta" && producto ? `${producto.nombre} ${kg(producto.contenidoKg)}${producto.precio ? `, ${pesos(producto.precio)}` : ""}` : plantilla === "feria" && feria ? `Feria en ${feria.lugar}, ${fechaLarga(feria.fecha)}` : PLANTILLAS.find(([p]) => p === plantilla)![1];

  useEffect(() => {
    if (falta) return;
    let vigente = true;
    (async () => {
      const svg = muestra.current?.querySelector("svg");
      if (!svg || !lienzo.current) return;
      const [bolsa, foto] = await Promise.all([bolsaAImagen(svg), plantilla === "oferta" && producto?.imagen ? cargarImagen(producto.imagen).catch(() => null) : null]);
      // Se dibuja aparte y se copia: si llega tarde una versión vieja, no pisa a la nueva.
      const borrador = document.createElement("canvas");
      await dibujarPieza(borrador, formato, pieza, bolsa, foto);
      if (!vigente || !lienzo.current) return;
      lienzo.current.width = borrador.width;
      lienzo.current.height = borrador.height;
      lienzo.current.getContext("2d")!.drawImage(borrador, 0, 0);
      setFalla(false);
    })().catch(() => vigente && setFalla(true));
    return () => { vigente = false; };
  }, [pieza, formato, falta, plantilla, producto]);

  const archivo = () => aArchivo(lienzo.current!, `${plantilla}-${formato}-${d.hoy}.png`);
  const hoyToca = diaDeSemana(d.hoy);
  const elegir = (p: PlantillaPieza, f: Formato) => { setPlantilla(p); setFormato(f); };
  return (
    <>
      <Cabeza titulo="Historias y publicaciones" bajada="Los precios y las fechas salen solos de lo que ya cargaste." />
      <div ref={muestra} hidden><Bolsa nivel={0.82} tono={plantilla === "feria" || plantilla === "llego" || plantilla === "encargo" ? "azul" : plantilla === "oferta" || plantilla === "envio" ? "tinta" : "azul"} contenido={producto?.categoria === "piedras" && plantilla === "oferta" ? "piedras" : "alimento"} /></div>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="order-2 space-y-6 lg:order-1">
          <Opciones titulo="¿Qué querés contar?" nombre="plantilla" valor={plantilla} cambiar={setPlantilla} opciones={PLANTILLAS} />
          <Opciones titulo="Formato" nombre="formato" valor={formato} cambiar={setFormato} opciones={[["historia", "Historia"], ["publicacion", "Publicación"]]} />
          {plantilla === "oferta" && <Selector etiqueta="Producto" value={productoId} onChange={(e) => setProducto(e.target.value)}>{d.productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} {kg(p.contenidoKg)}{p.precio === null ? " (sin precio)" : `, ${pesos(p.precio)}`}</option>)}</Selector>}
          {plantilla === "feria" && d.ferias.length > 0 && <Selector etiqueta="Feria" value={claveFeria} onChange={(e) => setFeria(e.target.value)}>{d.ferias.map((f) => <option key={f.clave} value={f.clave}>{capitalizar(fechaLarga(f.fecha))}, {f.lugar}</option>)}</Selector>}
          {plantilla === "llego" && (
            <fieldset><legend className="mb-2 font-bold">¿Qué llegó? Hasta 5</legend>
              <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto p-1">{d.productos.map((p) => <button key={p.id} type="button" className="chip min-h-12" aria-pressed={llegaron.includes(p.id)} disabled={!llegaron.includes(p.id) && llegaron.length >= 5} onClick={() => setLlegaron(llegaron.includes(p.id) ? llegaron.filter((x) => x !== p.id) : [...llegaron, p.id])}>{p.nombre} {kg(p.contenidoKg)}</button>)}</div>
            </fieldset>
          )}
          {!falta && (
            <>
              <AreaTexto etiqueta="Texto para acompañar" rows={5} value={texto} onChange={(e) => setPropio({ de: sugerido, texto: e.target.value })} />
              <BotonCopiar texto={texto}>Copiar texto</BotonCopiar>
              <div>
                <Casilla checked={enPortada} onChange={(e) => setEnPortada(e.target.checked)}>Mostrarla también en el inicio de la página</Casilla>
                <button type="button" className="boton boton-suave" disabled={enviando || subida.enviando} onClick={() => subida.enviar(async () => subirFoto(await archivo()), (imagen) => hacer("guardarPieza", { plantilla, titulo, texto, imagen, enPortada }, enPortada ? "Guardada y en la página" : "Pieza guardada"))}>{subida.enviando || enviando ? "Guardando…" : "Guardar pieza"}</button>
                <Falla error={error ?? subida.error} />
              </div>
            </>
          )}
        </div>
        <div className="order-1 lg:sticky lg:top-6 lg:order-2">
          {falta ? <p className="rounded-grande bg-blanco p-6 text-medio">{falta}</p> : (
            <>
              <canvas ref={lienzo} width={MEDIDAS[formato][0]} height={MEDIDAS[formato][1]} role="img" aria-label={`Vista previa: ${titulo}`} className="mx-auto h-auto max-h-[62dvh] w-auto max-w-full rounded-medio" />
              {falla && <p role="alert" className="mt-3 font-bold text-rojo">No pudimos armar la imagen. Recargá la página.</p>}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" className="boton boton-azul" onClick={async () => void compartir(await archivo(), texto)}><Subir className="size-5" /> Compartir</button>
                <button type="button" className="boton boton-suave" onClick={async () => descargar(await archivo())}><Bajar className="size-5" /> Descargar</button>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="mt-10">
        <Grupo titulo="Una semana tipo">
          <ul className="divide-y divide-linea">{CALENDARIO.map(([n, dia, que, p, f]) => <li key={dia} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><strong>{dia}{n === hoyToca && ", hoy"}</strong> <span className="block text-gris">{que}</span></span><button type="button" className={`boton ${n === hoyToca ? "boton-azul" : "boton-suave"}`} aria-label={`Armar la del ${dia.toLowerCase()}`} onClick={() => { elegir(p, f); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Armar</button></li>)}</ul>
        </Grupo>
        {d.piezas.length > 0 && (
          <Grupo titulo="Guardadas">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {d.piezas.map((p) => (
                <li key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- en /demo es una imagen en memoria */}
                  {p.imagen && <img src={p.imagen} alt="" loading="lazy" className="w-full rounded-medio" />}
                  <p className="mt-2 font-bold">{p.titulo}</p><p className="text-chico text-gris">{fechaCorta(fechaLocal(p.creadaEl))}</p>
                  <button type="button" className="enlace min-h-12" disabled={enviando} onClick={() => hacer("piezaEnPortada", { id: p.id, enPortada: !p.enPortada }, p.enPortada ? "Ya no está en el inicio" : "Se ve en el inicio")}>{p.enPortada ? "Sacar del inicio" : "Poner en el inicio"}</button>
                  <button type="button" className="enlace ml-4 min-h-12 text-rojo" disabled={enviando} aria-label={`Borrar ${p.titulo}`} onClick={() => hacer("borrarPieza", { id: p.id }, "Pieza borrada")}>Borrar</button>
                </li>
              ))}
            </ul>
          </Grupo>
        )}
      </div>
    </>
  );
}
