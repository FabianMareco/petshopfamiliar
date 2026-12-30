import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioPedido } from "@/componentes/publico/FormularioPedido";
import { BotonSalir, IngresoGoogle } from "@/componentes/publico/IngresoGoogle";
import { hayBase, obtenerAlmacen } from "@/lib/servidor/firebase";
import { sitioPublico } from "@/lib/servidor/publico";
import { sesionCliente } from "@/lib/servidor/sesion";

export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false } };

export default async function PaginaFinalizar() {
  const [sesion, sitio] = await Promise.all([sesionCliente(), sitioPublico()]);
  const cliente = sesion && hayBase ? await (await obtenerAlmacen()).leer("clientes", sesion.uid) : null;
  return (
    <div className="contenedor pb-24 pt-10 sm:pt-16">
      <h1 className="text-seccion">{sesion ? "¿A dónde te lo llevamos?" : "Un paso más"}</h1>
      {sesion ? (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-gris">Entraste como {sesion.email}. <BotonSalir /></p>
          <Suspense>
            <FormularioPedido
              sitio={sitio}
              inicial={{ nombre: cliente?.nombre || sesion.nombre, telefono: cliente?.telefono ?? "", direccion: cliente?.direcciones[0] ?? null, aceptaAvisos: cliente?.aceptaAvisos ?? false }}
            />
          </Suspense>
        </>
      ) : (
        <div className="mt-4 max-w-texto">
          <p className="mb-6 text-medio">Entrá para que podamos guardar tu pedido y mostrarte cómo va. No te pedimos contraseña.</p>
          <IngresoGoogle whatsapp={sitio.whatsapp} conCarrito />
        </div>
      )}
    </div>
  );
}
