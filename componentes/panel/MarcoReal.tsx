"use client";
import { useMemo, type ReactNode } from "react";
import { accionSalir, ejecutarPanel, subirFotoPanel } from "@/app/panel/acciones";
import type { Rol } from "@/lib/dominio/tipos";
import { ProveedorPanel, type Panel } from "./contexto";
import { Marco, useAviso } from "./Marco";

/** Aparte de Marco para que /demo no cargue nada que hable con el servidor. */
export function MarcoReal({ rol, nombre, children }: { rol: Rol; nombre: string; children: ReactNode }) {
  const { mensaje, avisar } = useAviso();
  const panel = useMemo<Panel>(
    () => ({
      base: "/panel", rol, nombre, avisar,
      ejecutar: ejecutarPanel,
      subirFoto: (archivo) => {
        const f = new FormData();
        f.set("archivo", archivo);
        return subirFotoPanel(f);
      },
      urlComprobante: (id) => `/api/comprobantes/${id}`,
      salir: () => void accionSalir(),
    }),
    [rol, nombre, avisar],
  );
  return <ProveedorPanel value={panel}><Marco mensaje={mensaje}>{children}</Marco></ProveedorPanel>;
}

