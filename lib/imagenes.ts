"use client";

const CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/** Las fotos salen de Cloudinary al tamaño justo, sin gastar tráfico ni procesamiento de Netlify. */
export default function cargadorDeImagenes({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const m = CLOUDINARY.exec(src);
  if (m) return `${m[1]}f_auto,q_${quality ?? "auto"},c_limit,w_${width}/${m[2]}`;
  return src.startsWith("/") ? `${src}?w=${width}` : src;
}
