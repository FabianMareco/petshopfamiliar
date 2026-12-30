"use client";
import { useState } from "react";
import { Subir } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { aArchivo, compartir, estilosDelSitio } from "@/lib/cliente/lienzo";
import { fechaCorta, kg, pesos } from "@/lib/dominio/formato";
import { NOMBRE } from "@/lib/dominio/predeterminados";
import { telefonoLegible } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { Cabeza } from "../contexto";

type D = DatosDe<"lista">;
const precioDe = (p: D["productos"][number]) => (p.precio === null ? "consultar" : pesos(p.precio));
const grupos = (d: D) => [["Alimento", d.productos.filter((p) => p.categoria === "alimento")], ["Piedras sanitarias", d.productos.filter((p) => p.categoria === "piedras")]] as const;

export function textoLista(d: D): string {
  const partes = grupos(d).filter(([, ps]) => ps.length).map(([t, ps]) => `*${t}*\n${ps.map((p) => `${p.nombre} ${kg(p.contenidoKg)}: ${precioDe(p)}`).join("\n")}`);
  return `*${NOMBRE}*\nPrecios al ${fechaCorta(d.hoy)}\n\n${partes.join("\n\n")}\n\nTe lo llevamos a tu casa.`.replaceAll("\u00a0", " ");
}
async function imagenLista(d: D): Promise<File> {
  const { color, titulo, texto } = await estilosDelSitio();
  const ancho = 1080, renglon = 58, x = 64;
  const lista = grupos(d).filter(([, ps]) => ps.length);
  const alto = 250 + lista.reduce((s, [, ps]) => s + 100 + ps.length * renglon, 0) + 130;
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const c = lienzo.getContext("2d")!;
  c.fillStyle = color.blanco; c.fillRect(0, 0, ancho, alto);
  c.fillStyle = color.azul; c.fillRect(0, 0, ancho, 200);
  c.fillStyle = color.blanco; c.font = `700 72px ${titulo}`; c.fillText(NOMBRE, x, 105);
  c.font = `400 34px ${texto}`; c.fillText(`Precios al ${fechaCorta(d.hoy)}`, x, 160);
  let y = 220;
  for (const [t, ps] of lista) {
    y += 70; c.fillStyle = color.tinta; c.textAlign = "left"; c.font = `700 44px ${titulo}`; c.fillText(t, x, y); y += 30;
    for (const p of ps) {
      c.fillStyle = color.linea; c.fillRect(x, y, ancho - x * 2, 2);
      c.fillStyle = color.tinta; c.textAlign = "left"; c.font = `400 34px ${texto}`; c.fillText(`${p.nombre} ${kg(p.contenidoKg)}`, x, y + 41, 700);
      c.textAlign = "right"; c.font = `700 36px ${titulo}`; c.fillText(precioDe(p), ancho - x, y + 41);
      y += renglon;
    }
  }
  c.textAlign = "left"; c.fillStyle = color.gris; c.font = `400 34px ${texto}`; c.fillText(`Pedidos por WhatsApp: ${telefonoLegible(d.whatsapp)}`, x, alto - 60);
  return aArchivo(lienzo, `precios-${d.hoy}.png`);
}
export function ListaPrecios({ datos: d }: { datos: D }) {
  const [trabajando, setTrabajando] = useState(false);
  const [falla, setFalla] = useState(false);
  return (
    <>
      <Cabeza volver={["/productos", "Volver a productos"]} titulo="Lista para WhatsApp" bajada="Solo lleva nombres y precios de venta.">
        <button type="button" className="boton boton-azul" disabled={trabajando} onClick={async () => { setTrabajando(true); setFalla(false); try { await compartir(await imagenLista(d)); } catch { setFalla(true); } setTrabajando(false); }}><Subir className="size-5" />{trabajando ? "Armando…" : "Compartir imagen"}</button>
        <BotonCopiar texto={() => textoLista(d)}>Copiar texto</BotonCopiar>
      </Cabeza>
      {falla && <p role="alert" className="mb-4 font-bold text-rojo">No pudimos armar la imagen. Probá con el texto.</p>}
      <pre className="whitespace-pre-wrap rounded-grande bg-blanco p-5 font-texto">{textoLista(d)}</pre>
    </>
  );
}
