"use client";

/** Una foto de celular pesa 5 u 8 MB. A 2000 px se lee igual y sube rápido con datos móviles. */
export async function achicarFoto(archivo: File, lado = 2000): Promise<File> {
  if (!archivo.type.startsWith("image/") || archivo.size < 900_000) return archivo;
  try {
    const mapa = await createImageBitmap(archivo);
    const escala = Math.min(1, lado / Math.max(mapa.width, mapa.height));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(mapa.width * escala);
    lienzo.height = Math.round(mapa.height * escala);
    const c = lienzo.getContext("2d")!;
    c.fillStyle = "white";
    c.fillRect(0, 0, lienzo.width, lienzo.height);
    c.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
    mapa.close();
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/jpeg", 0.85));
    return blob && blob.size < archivo.size ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : archivo;
  } catch {
    return archivo;
  }
}
