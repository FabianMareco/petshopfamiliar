import { ctxVisitante } from "@/lib/servidor/pedido";
import { autenticacion } from "@/lib/servidor/firebase";
import { abrirSesion, cerrarSesion, clienteDesdeToken, COOKIE_CLIENTE } from "@/lib/servidor/sesion";
import { ErrorDeNegocio } from "@/lib/servicios/contexto";

function mismoOrigen(req: Request): boolean {
  const origen = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return Boolean(origen && host && new URL(origen).host === host);
  } catch {
    return false;
  }
}
const falla = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!mismoOrigen(req)) return falla("Origen no permitido", 403);
  try {
    await ctxVisitante("ingreso", 30, 15);
    const cuerpo = (await req.json().catch(() => null)) as { idToken?: unknown } | null;
    if (typeof cuerpo?.idToken !== "string") return falla("Falta el ingreso", 400);
    const token = await autenticacion().verifyIdToken(cuerpo.idToken, true);
    if (!clienteDesdeToken(token)) return falla("Entrá con una cuenta de Google que tenga el correo verificado.", 403);
    // Un token robado y guardado no sirve para abrir una sesión nueva.
    if (Date.now() / 1000 - token.auth_time > 300) return falla("El ingreso venció. Probá de nuevo.", 401);
    await abrirSesion(COOKIE_CLIENTE, cuerpo.idToken);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return falla(e.message, 429);
    console.error("ingreso de cliente", e instanceof Error ? e.message : e);
    return falla("No pudimos validar el ingreso. Probá de nuevo.", 401);
  }
}
export async function DELETE(req: Request) {
  if (!mismoOrigen(req)) return falla("Origen no permitido", 403);
  await cerrarSesion(COOKIE_CLIENTE);
  return Response.json({ ok: true });
}
