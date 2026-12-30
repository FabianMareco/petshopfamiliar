import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { MarcoReal } from "@/componentes/panel/MarcoReal";
import { Pantalla } from "@/componentes/panel/Pantalla";
import type { Rol } from "@/lib/dominio/tipos";
import { cargarVista, resolverRuta } from "@/lib/panel/vistas";
import { ErrorDeNegocio } from "@/lib/servicios/contexto";
import { archivarVencidos, limpiarComprobantes } from "@/lib/servicios/gestion";
import { borrarPrivado } from "@/lib/servidor/archivos";
import { ctxPanel } from "@/lib/servidor/panel";
import { sesionPanel } from "@/lib/servidor/sesion";

type Props = { params: Promise<{ ruta?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = resolverRuta((await params).ruta ?? []);
  return { title: `${r?.titulo ?? "Panel"}, panel`, robots: { index: false, follow: false } };
}
export default async function PaginaPanel({ params, searchParams }: Props) {
  const actor = await sesionPanel();
  if (!actor) redirect("/panel/ingresar");
  const ruta = (await params).ruta ?? [];
  if (actor.rol === "reparto" && ruta.length === 0) redirect("/panel/reparto");
  const r = resolverRuta(ruta);
  if (!r) notFound();
  const busqueda = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const parametros = { ...busqueda, id: r.id };
  const ctx = await ctxPanel(actor);
  let datos: unknown;
  try {
    datos = await cargarVista(ctx, r.vista, parametros);
  } catch (e) {
    if (e instanceof ErrorDeNegocio && e.codigo === "sin_permiso") redirect("/panel/reparto");
    if (e instanceof ErrorDeNegocio) notFound();
    throw e;
  }
  // No hay tareas programadas en el plan gratis: la limpieza corre cuando la familia abre el panel.
  if (r.vista === "hoy")
    after(() => Promise.all([archivarVencidos(ctx), limpiarComprobantes(ctx, borrarPrivado)]).then(() => undefined, (e) => console.error("mantenimiento", e)));
  return (
    <MarcoReal rol={actor.rol as Rol} nombre={actor.nombre}>
      <Pantalla vista={r.vista} datos={datos} params={parametros} />
    </MarcoReal>
  );
}
