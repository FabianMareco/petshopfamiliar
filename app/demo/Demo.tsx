"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ProveedorPanel, type Panel } from "@/componentes/panel/contexto";
import { Marco, useAviso } from "@/componentes/panel/Marco";
import { Pantalla } from "@/componentes/panel/Pantalla";
import type { AlmacenMemoria } from "@/lib/almacen/memoria";
import { buscarAccion, type CtxPanel, type PuertoUsuarios } from "@/lib/panel/acciones";
import { cargarVista, resolverRuta, type NombreVista } from "@/lib/panel/vistas";
import { ErrorDeNegocio, exigir } from "@/lib/servicios/contexto";
import { resolver } from "@/lib/servicios/resolver";
import { sembrarDemo } from "./datos";

const YO = { uid: "demo", nombre: "Demostración", rol: "dueno" as const };
let usuarios = [{ uid: "demo", nombre: "Demostración", correo: "familia@example.com", rol: "dueno" as const }, { uid: "r1", nombre: "Reparto", correo: "reparto@example.com", rol: "reparto" as const }] as Awaited<ReturnType<PuertoUsuarios["listar"]>>;
const puerto: PuertoUsuarios = {
  listar: async () => usuarios,
  invitar: async (u) => {
    exigir(!usuarios.some((x) => x.correo === u.correo), "Ese correo ya tiene acceso.", "repetido");
    usuarios = [...usuarios, { ...u, uid: crypto.randomUUID() }];
    return { enlace: "https://example.com/crear-clave" };
  },
  quitar: async (uid) => void (usuarios = usuarios.filter((u) => u.uid !== uid)),
};
/** Vive en la memoria de esta pestaña: al recargar, todo vuelve a empezar. */
let base: Promise<AlmacenMemoria> | null = null;
async function contexto(): Promise<CtxPanel> {
  return { almacen: await (base ??= sembrarDemo(new Date())), ahora: new Date(), actor: YO, usuarios: puerto };
}
const aTexto = (archivo: File) => new Promise<string>((ok, mal) => {
  const l = new FileReader();
  l.onload = () => ok(String(l.result));
  l.onerror = mal;
  l.readAsDataURL(archivo);
});

type Cargada = { clave: string; vista: NombreVista; datos: unknown; params: Record<string, string | undefined> } | { clave: string; error: string };
export function Demo() {
  const ruta = usePathname().replace(/^\/demo\/?/, "").split("/").filter(Boolean).join("/");
  const busqueda = useSearchParams().toString();
  const router = useRouter();
  const { mensaje, avisar } = useAviso();
  const [version, setVersion] = useState(0);
  const [cargada, setCargada] = useState<Cargada | null>(null);
  const clave = `${ruta}?${busqueda}`;

  useEffect(() => {
    let vigente = true;
    (async () => {
      const r = resolverRuta(ruta ? ruta.split("/") : []);
      if (!r) return { clave, error: "Esa pantalla no existe." };
      document.title = `${r.titulo}, demostración`;
      const params = { ...Object.fromEntries(new URLSearchParams(busqueda)), id: r.id };
      try {
        return { clave, vista: r.vista, params, datos: await cargarVista(await contexto(), r.vista, params) };
      } catch (e) {
        if (e instanceof ErrorDeNegocio) return { clave, error: e.message };
        throw e;
      }
    })().then((c) => vigente && setCargada(c));
    return () => { vigente = false; };
  }, [ruta, busqueda, clave, version]);

  const ejecutar = useCallback<Panel["ejecutar"]>(async (nombre, entrada) => {
    const ctx = await contexto();
    const accion = buscarAccion(nombre, YO.rol);
    const r = await resolver(accion.esquema, entrada, (e) => accion.hacer(ctx, e));
    if (r.ok) setVersion((v) => v + 1);
    return r;
  }, []);
  const panel = useMemo<Panel>(() => ({
    base: "/demo", rol: "dueno", nombre: YO.nombre, ejecutar, avisar,
    subirFoto: async (archivo) => ({ ok: true, datos: await aTexto(archivo) }),
    urlComprobante: () => "/demo-comprobante.svg",
    salir: () => router.push("/"),
  }), [ejecutar, avisar, router]);

  return (
    <ProveedorPanel value={panel}>
      <Marco mensaje={mensaje} aviso={
        <aside aria-label="Demostración" className="flex flex-wrap items-center justify-center gap-x-4 bg-naranja px-5 py-3 text-center font-bold">
          Demostración con datos inventados. Lo que cambies se borra al recargar.
          <Link href="/" prefetch={false} className="underline underline-offset-4">Ver la página</Link>
        </aside>
      }>
        {!cargada || cargada.clave !== clave ? <p className="py-10 text-gris">Cargando…</p> : "error" in cargada ? <h1 className="text-seccion">{cargada.error}</h1> : <Pantalla vista={cargada.vista} datos={cargada.datos} params={cargada.params} />}
      </Marco>
    </ProveedorPanel>
  );
}
