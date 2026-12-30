import { abrirPrivado } from "@/lib/servidor/archivos";
import { obtenerAlmacen } from "@/lib/servidor/firebase";
import { sesionCliente, sesionPanel } from "@/lib/servidor/sesion";

/** Lo ven quien lo subió y el rol dueno. A los demás se les responde como si no existiera. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = () => new Response("No encontrado", { status: 404 });
  const { id } = await params;
  if (!/^[\w-]{1,80}$/.test(id)) return no();
  const [cliente, panel] = await Promise.all([sesionCliente(), sesionPanel()]);
  if (!cliente && panel?.rol !== "dueno") return no();
  const c = await (await obtenerAlmacen()).leer("comprobantes", id);
  if (!c || (panel?.rol !== "dueno" && c.clienteId !== cliente?.uid)) return no();
  const a = await abrirPrivado(c.archivo);
  if ("url" in a) return new Response(null, { status: 302, headers: { Location: a.url, "Cache-Control": "private, no-store" } });
  return new Response(new Uint8Array(a.bytes), {
    headers: { "Content-Type": c.archivo.tipo, "Content-Disposition": "inline", "Cache-Control": "private, no-store" },
  });
}
