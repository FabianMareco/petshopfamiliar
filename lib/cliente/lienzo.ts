"use client";

export interface Paleta { tinta: string; azul: string; naranja: string; nube: string; blanco: string; gris: string; linea: string; azulClaro: string }
/** Los colores y las letras salen de los tokens del sitio, no se repiten acá. */
export async function estilosDelSitio(): Promise<{ color: Paleta; titulo: string; texto: string }> {
  const s = getComputedStyle(document.documentElement);
  const c = (n: string) => s.getPropertyValue(`--color-${n}`).trim();
  const titulo = s.getPropertyValue("--fuente-titulo").trim() || "sans-serif";
  const texto = s.getPropertyValue("--fuente-texto").trim() || "sans-serif";
  // Solo la primera familia: la de reemplazo apunta a Arial, que en Android no existe, y haría fallar todo.
  const propia = (f: string) => f.split(",")[0];
  await Promise.allSettled([document.fonts.load(`700 40px ${propia(titulo)}`), document.fonts.load(`400 40px ${propia(texto)}`), document.fonts.load(`700 40px ${propia(texto)}`)]);
  return { titulo, texto, color: { tinta: c("tinta"), azul: c("azul"), naranja: c("naranja"), nube: c("nube"), blanco: c("blanco"), gris: c("gris"), linea: c("linea"), azulClaro: c("azul-claro") } };
}
export function aArchivo(lienzo: HTMLCanvasElement, nombre: string): Promise<File> {
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(new File([b], nombre, { type: "image/png" })) : mal(new Error("No se pudo crear la imagen"))), "image/png"));
}
export function descargar(archivo: File) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(archivo);
  a.download = archivo.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
/** Abre el menú de compartir del celular; si no existe, descarga. */
export async function compartir(archivo: File, texto?: string): Promise<"compartido" | "descargado" | "cancelado"> {
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], text: texto });
      return "compartido";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelado";
    }
  }
  descargar(archivo);
  return "descargado";
}
