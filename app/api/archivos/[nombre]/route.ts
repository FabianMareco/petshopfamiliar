import { leerPublicaLocal } from "@/lib/servidor/archivos";

/** Solo en desarrollo, cuando no hay Cloudinary. */
export async function GET(_: Request, { params }: { params: Promise<{ nombre: string }> }) {
  const a = await leerPublicaLocal((await params).nombre);
  if (!a) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(a.bytes), { headers: { "Content-Type": a.tipo, "Cache-Control": "public, max-age=31536000, immutable" } });
}
