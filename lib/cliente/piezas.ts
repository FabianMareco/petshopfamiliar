"use client";
import { fechaLarga, hora, kg, pesos } from "@/lib/dominio/formato";
import type { Horario, PlantillaPieza } from "@/lib/dominio/tipos";
import { estilosDelSitio, type Paleta } from "./lienzo";

export type Formato = "historia" | "publicacion";
export const MEDIDAS: Record<Formato, [ancho: number, alto: number]> = { historia: [1080, 1920], publicacion: [1080, 1350] };
export interface DatosPieza {
  plantilla: PlantillaPieza;
  hoy: string;
  whatsapp: string;
  instagram: string;
  producto: { nombre: string; contenidoKg: number; precio: number | null; marca: string | null; imagen: string | null } | null;
  llegaron: { nombre: string; contenidoKg: number }[];
  feria: { lugar: string; direccion: string | null; fecha: string; desde: string; hasta: string } | null;
  horarios: Horario[];
  zonas: string[];
}
type Color = keyof Paleta;
const FONDO: Record<PlantillaPieza, { fondo: Color; texto: Color; acento: Color; tinta: Color }> = {
  oferta: { fondo: "azul", texto: "blanco", acento: "naranja", tinta: "tinta" },
  feria: { fondo: "naranja", texto: "tinta", acento: "tinta", tinta: "blanco" },
  llego: { fondo: "tinta", texto: "blanco", acento: "naranja", tinta: "tinta" },
  encargo: { fondo: "nube", texto: "tinta", acento: "azul", tinta: "blanco" },
  horarios: { fondo: "azulClaro", texto: "tinta", acento: "azul", tinta: "blanco" },
  envio: { fondo: "azul", texto: "blanco", acento: "naranja", tinta: "tinta" },
};
export function cuandoEsFeria(fecha: string, hoy: string): string {
  return fecha === hoy ? "Hoy" : `El ${fechaLarga(fecha).replace(",", "")}`;
}

function renglones(c: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const r: string[] = [];
  let actual = "";
  for (const palabra of texto.split(" ")) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && c.measureText(prueba).width > ancho) {
      r.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  if (actual) r.push(actual);
  return r;
}
/** Achica la letra hasta que entre: un nombre largo o un precio de siete cifras nunca se corta. */
function escribir(c: CanvasRenderingContext2D, texto: string, o: { x: number; y: number; ancho: number; alto: number; cuerpo: number; fuente: string; peso?: number; interlinea?: number }): number {
  const inter = o.interlinea ?? 1;
  let cuerpo = o.cuerpo;
  let lineas: string[] = [];
  for (; cuerpo > 24; cuerpo -= 4) {
    c.font = `${o.peso ?? 700} ${cuerpo}px ${o.fuente}`;
    lineas = renglones(c, texto, o.ancho);
    if (lineas.length * cuerpo * inter <= o.alto && lineas.every((l) => c.measureText(l).width <= o.ancho)) break;
  }
  c.textBaseline = "top";
  lineas.forEach((l, i) => c.fillText(l, o.x, o.y + i * cuerpo * inter));
  return o.y + lineas.length * cuerpo * inter;
}
function redondeado(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
export function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => mal(new Error("No se pudo cargar la imagen"));
    i.src = src;
  });
}
/** La bolsa del sitio, pasada a imagen con sus colores ya resueltos y a tamaño grande para que no pierda nitidez. */
export async function bolsaAImagen(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copia = svg.cloneNode(true) as SVGSVGElement;
  const originales = svg.querySelectorAll<SVGElement>("*");
  copia.querySelectorAll<SVGElement>("*").forEach((n, i) => {
    const s = getComputedStyle(originales[i]);
    if (s.fill) n.setAttribute("fill", s.fill);
    if (s.stroke !== "none") n.setAttribute("stroke", s.stroke);
    n.removeAttribute("class");
  });
  const { width, height } = svg.viewBox.baseVal;
  copia.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copia.setAttribute("width", String(width * 4));
  copia.setAttribute("height", String(height * 4));
  // Las letras del sitio no llegan adentro de un SVG suelto: la marca se escribe después, en el lienzo.
  copia.querySelectorAll("text").forEach((t) => t.remove());
  return cargarImagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`);
}

export async function dibujarPieza(lienzo: HTMLCanvasElement, formato: Formato, d: DatosPieza, bolsa: HTMLImageElement, foto: HTMLImageElement | null): Promise<void> {
  const [W, H] = MEDIDAS[formato];
  const e = await estilosDelSitio();
  const t = FONDO[d.plantilla];
  const col = (k: Color) => e.color[k];
  lienzo.width = W;
  lienzo.height = H;
  const c = lienzo.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  const X = 80;
  const ancho = W - X * 2;
  // Instagram tapa la parte de arriba y la de abajo de las historias.
  const arriba = formato === "historia" ? 250 : 80;
  const abajo = H - (formato === "historia" ? 300 : 80);
  const pie = abajo - 90;
  c.fillStyle = col(t.fondo);
  c.fillRect(0, 0, W, H);

  function dibujarBolsa(x: number, y: number, alto: number, etiqueta = "") {
    const w = (alto * bolsa.width) / bolsa.height;
    c.drawImage(bolsa, x, y, w, alto);
    if (etiqueta) {
      c.fillStyle = col("blanco");
      c.textAlign = "center";
      escribir(c, etiqueta, { x: x + w / 2, y: y + alto * 0.17, ancho: w * 0.72, alto: alto * 0.2, cuerpo: alto * 0.1, fuente: e.titulo });
      c.textAlign = "left";
    }
    return w;
  }
  const letra = (k: Color) => (c.fillStyle = col(k));
  letra(t.texto);

  if (d.plantilla === "oferta" && d.producto) {
    const p = d.producto;
    const y = escribir(c, `${p.nombre} ${kg(p.contenidoKg)}`, { x: X, y: arriba, ancho, alto: 330, cuerpo: 150, fuente: e.titulo, interlinea: 0.98 });
    const altoPrecio = 250;
    const yPrecio = pie - altoPrecio - 50;
    const hueco = yPrecio - y - 90;
    if (foto) {
      letra("blanco");
      redondeado(c, X, y + 45, ancho, hueco, 60);
      const k = Math.min((ancho - 100) / foto.width, (hueco - 80) / foto.height);
      c.drawImage(foto, W / 2 - (foto.width * k) / 2, y + 45 + hueco / 2 - (foto.height * k) / 2, foto.width * k, foto.height * k);
    } else {
      const w = (hueco * bolsa.width) / bolsa.height;
      dibujarBolsa(W / 2 - w / 2, y + 45, hueco, p.marca ?? "");
    }
    letra(t.acento);
    redondeado(c, X, yPrecio, ancho, altoPrecio, 125);
    letra(t.tinta);
    c.textAlign = "center";
    const precio = p.precio === null ? "Consultanos" : pesos(p.precio);
    c.font = `700 210px ${e.titulo}`;
    const cuerpo = Math.min(210, (210 * (ancho - 130)) / c.measureText(precio).width);
    c.font = `700 ${cuerpo}px ${e.titulo}`;
    c.textBaseline = "middle";
    c.fillText(precio, W / 2, yPrecio + altoPrecio / 2 + cuerpo * 0.03);
    c.textAlign = "left";
  } else if (d.plantilla === "feria" && d.feria) {
    const f = d.feria;
    let y = escribir(c, `${cuandoEsFeria(f.fecha, d.hoy)} estamos en la feria`, { x: X, y: arriba, ancho, alto: formato === "historia" ? 620 : 440, cuerpo: 190, fuente: e.titulo, interlinea: 0.95 });
    y = escribir(c, f.lugar, { x: X, y: y + 50, ancho, alto: 180, cuerpo: 90, fuente: e.titulo });
    if (f.direccion) y = escribir(c, f.direccion, { x: X, y: y + 10, ancho, alto: 110, cuerpo: 50, fuente: e.texto, peso: 400, interlinea: 1.2 });
    const alto = 190;
    letra(t.acento);
    redondeado(c, X, pie - alto - 50, ancho, alto, 95);
    letra(t.tinta);
    c.textAlign = "center";
    escribir(c, `De ${hora(f.desde)} a ${hora(f.hasta)} h`, { x: W / 2, y: pie - alto - 50 + 52, ancho: ancho - 100, alto: 110, cuerpo: 96, fuente: e.titulo });
    c.textAlign = "left";
    const hueco = pie - alto - 50 - y - 80;
    if (hueco > 180) dibujarBolsa(W - X - (hueco * bolsa.width) / bolsa.height, y + 40, hueco);
  } else if (d.plantilla === "llego") {
    let y = escribir(c, "Llegó mercadería", { x: X, y: arriba, ancho, alto: 400, cuerpo: 200, fuente: e.titulo, interlinea: 0.95 }) + 70;
    const alto = Math.min(170, (pie - 40 - y) / Math.max(1, d.llegaron.length));
    for (const p of d.llegaron) {
      letra(t.acento);
      c.fillRect(X, y, ancho, 6);
      letra(t.texto);
      c.font = `700 60px ${e.titulo}`;
      const tam = kg(p.contenidoKg);
      const w = c.measureText(tam).width;
      c.textBaseline = "top";
      c.fillText(tam, W - X - w, y + alto * 0.3);
      escribir(c, p.nombre, { x: X, y: y + alto * 0.3, ancho: ancho - w - 40, alto: alto * 0.62, cuerpo: 60, fuente: e.titulo });
      y += alto;
    }
    const hueco = pie - y - 40;
    if (hueco > 220) dibujarBolsa(W - X - (hueco * bolsa.width) / bolsa.height, y + 20, hueco);
  } else if (d.plantilla === "encargo") {
    const y = escribir(c, "¿No encontrás tu marca?", { x: X, y: arriba, ancho, alto: formato === "historia" ? 560 : 400, cuerpo: 190, fuente: e.titulo, interlinea: 0.95 });
    letra(t.acento);
    const y2 = escribir(c, "La conseguimos por pedido", { x: X, y: y + 40, ancho, alto: 260, cuerpo: 120, fuente: e.titulo, interlinea: 1 });
    const hueco = pie - y2 - 90;
    dibujarBolsa(W / 2 - (hueco * bolsa.width) / bolsa.height / 2, y2 + 50, hueco, "¿?");
  } else if (d.plantilla === "horarios") {
    let y = escribir(c, "Cuándo estamos", { x: X, y: arriba, ancho, alto: 420, cuerpo: 200, fuente: e.titulo, interlinea: 0.95 }) + 80;
    const alto = Math.min(300, (pie - 40 - y) / Math.max(1, d.horarios.length));
    for (const h of d.horarios) {
      letra(t.acento);
      c.fillRect(X, y, ancho, 6);
      letra(t.texto);
      escribir(c, h.dias, { x: X, y: y + alto * 0.14, ancho, alto: alto * 0.26, cuerpo: Math.min(58, alto * 0.24), fuente: e.texto, peso: 400 });
      letra(t.acento);
      escribir(c, `${hora(h.desde)} a ${hora(h.hasta)} h`, { x: X, y: y + alto * 0.42, ancho, alto: alto * 0.52, cuerpo: Math.min(130, alto * 0.48), fuente: e.titulo });
      y += alto;
    }
  } else if (d.plantilla === "envio") {
    const y = escribir(c, "Envío sin cargo", { x: X, y: arriba, ancho, alto: 440, cuerpo: 220, fuente: e.titulo, interlinea: 0.93 }) + 60;
    const lista = d.zonas.slice(0, 9);
    const alto = Math.min(140, (pie - 60 - y) / Math.max(1, lista.length));
    lista.forEach((z, i) => {
      letra("naranja");
      c.beginPath();
      c.arc(X + 20, y + i * alto + alto / 2, 20, 0, Math.PI * 2);
      c.fill();
      letra(t.texto);
      escribir(c, z, { x: X + 75, y: y + i * alto + alto * 0.2, ancho: ancho - 75, alto: alto * 0.75, cuerpo: Math.min(84, alto * 0.62), fuente: e.titulo });
    });
  }
  letra(t.texto);
  c.textBaseline = "alphabetic";
  c.font = `700 52px ${e.titulo}`;
  c.fillText("Pet Shop Family", X, abajo - 8);
  c.textAlign = "right";
  c.font = `400 40px ${e.texto}`;
  c.fillText(d.whatsapp, W - X, abajo - 8);
  c.textAlign = "left";
}
