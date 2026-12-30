import type { Metadata } from "next";
import { sitioPublico } from "@/lib/servidor/publico";
import { FormularioArrepentimiento } from "./FormularioArrepentimiento";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Botón de arrepentimiento", description: "Cancelá una compra dentro de los 10 días corridos, sin dar explicaciones.", alternates: { canonical: "/arrepentimiento" } };

export default async function PaginaArrepentimiento() {
  const { whatsapp } = await sitioPublico();
  return (
    <div className="contenedor grid gap-10 pb-24 pt-10 sm:pt-16 lg:grid-cols-2 lg:gap-16">
      <div>
        <h1 className="text-seccion">Botón de arrepentimiento</h1>
        <div className="mt-4 max-w-texto space-y-3 text-medio">
          <p>¿Cambiaste de idea? Tenés 10 días corridos para cancelar la compra, desde que recibís el producto o desde que compraste, lo último que ocurra.</p>
          <p>No hace falta dar un motivo ni tener una cuenta. La devolución no te cuesta nada.</p>
          <p>Al enviar te damos un código. Guardalo: es la constancia de tu pedido.</p>
        </div>
      </div>
      <FormularioArrepentimiento whatsapp={whatsapp} />
    </div>
  );
}
