import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary, type UploadApiOptions } from "cloudinary";
import type { ArchivoGuardado } from "@/lib/dominio/tipos";
import { ErrorDeNegocio, exigir } from "@/lib/servicios/contexto";

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, FIRESTORE_EMULATOR_HOST } = process.env;
const hayCloudinary = Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET);
if (hayCloudinary) {
  cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
}
/** Solo para desarrollo: en un hosting sin disco, lo guardado acá se perdería. */
const LOCAL = path.join(process.cwd(), ".datos-locales");
const puedeLocal = Boolean(FIRESTORE_EMULATOR_HOST) || process.env.NODE_ENV === "development";

export const MAXIMO_BYTES = 5 * 1024 * 1024;
const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** El tipo sale del contenido. La extensión y lo que declara el navegador se pueden falsear. */
export function tipoPorContenido(b: Uint8Array): string | null {
  const ascii = (desde: number, hasta: number) => String.fromCharCode(...b.subarray(desde, hasta));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 5) === "%PDF-") return "application/pdf";
  return null;
}
export async function leerSubida(archivo: unknown, admitePdf: boolean) {
  exigir(archivo instanceof File && archivo.size > 0, "Elegí un archivo.", "archivo");
  exigir(archivo.size <= MAXIMO_BYTES, "El archivo pesa más de 5 MB. Sacale una captura y subí esa.", "archivo");
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const tipo = tipoPorContenido(bytes);
  exigir(tipo && (admitePdf || tipo !== "application/pdf"), admitePdf ? "Subí una foto, una captura o un PDF." : "Subí una foto en JPG, PNG o WebP.", "archivo");
  return { bytes, tipo, huella: createHash("sha256").update(bytes).digest("hex") };
}

async function subir(bytes: Buffer, opciones: UploadApiOptions) {
  return new Promise<{ public_id: string; secure_url: string }>((ok, mal) => {
    cloudinary.uploader.upload_stream({ resource_type: "image", ...opciones }, (e, r) => (r ? ok(r) : mal(e))).end(bytes);
  });
}
function sinDestino(): never {
  throw new ErrorDeNegocio("Todavía no se pueden subir archivos. Mandalo por WhatsApp.", "sin_archivos");
}

export async function guardarPrivado(bytes: Buffer, tipo: string): Promise<ArchivoGuardado> {
  const nombre = randomUUID();
  if (hayCloudinary) {
    const r = await subir(bytes, { type: "authenticated", folder: "petshopfamily/comprobantes", public_id: nombre });
    return { proveedor: "cloudinary", ruta: r.public_id, tipo, bytes: bytes.length };
  }
  if (!puedeLocal) sinDestino();
  const ruta = `${nombre}.${EXTENSION[tipo]}`;
  await mkdir(path.join(LOCAL, "comprobantes"), { recursive: true });
  await writeFile(path.join(LOCAL, "comprobantes", ruta), bytes);
  return { proveedor: "local", ruta, tipo, bytes: bytes.length };
}
/** Un enlace que vence en dos minutos, o el contenido si está en el disco local. */
export async function abrirPrivado(a: ArchivoGuardado): Promise<{ url: string } | { bytes: Buffer }> {
  if (a.proveedor === "cloudinary") {
    return {
      url: cloudinary.utils.private_download_url(a.ruta, EXTENSION[a.tipo], {
        type: "authenticated",
        resource_type: "image",
        expires_at: Math.floor(Date.now() / 1000) + 120,
      }),
    };
  }
  return { bytes: await readFile(path.join(LOCAL, "comprobantes", path.basename(a.ruta))) };
}
export async function borrarPrivado(a: ArchivoGuardado): Promise<void> {
  if (a.proveedor === "cloudinary") await cloudinary.uploader.destroy(a.ruta, { type: "authenticated", resource_type: "image", invalidate: true });
  else await rm(path.join(LOCAL, "comprobantes", path.basename(a.ruta)), { force: true });
}

export async function guardarPublica(bytes: Buffer, tipo: string): Promise<string> {
  if (hayCloudinary) return (await subir(bytes, { folder: "petshopfamily/fotos", public_id: randomUUID() })).secure_url;
  if (!puedeLocal) sinDestino();
  const nombre = `${randomUUID()}.${EXTENSION[tipo]}`;
  await mkdir(path.join(LOCAL, "fotos"), { recursive: true });
  await writeFile(path.join(LOCAL, "fotos", nombre), bytes);
  return `/api/archivos/${nombre}`;
}
export async function leerPublicaLocal(nombre: string): Promise<{ bytes: Buffer; tipo: string } | null> {
  if (!puedeLocal || !/^[\w-]+\.(jpg|png|webp)$/.test(nombre)) return null;
  try {
    const bytes = await readFile(path.join(LOCAL, "fotos", nombre));
    return { bytes, tipo: tipoPorContenido(bytes) ?? "application/octet-stream" };
  } catch {
    return null;
  }
}
