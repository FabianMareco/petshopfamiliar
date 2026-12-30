import type { Metadata } from "next";
import { BotonBaja } from "./BotonBaja";

export const metadata: Metadata = { title: "Dejar de recibir avisos", robots: { index: false } };

/** Pide confirmar: WhatsApp abre los enlaces solo para armar la vista previa. */
export default async function PaginaBaja({ params }: { params: Promise<{ token: string }> }) {
  return (
    <div className="contenedor min-h-96 pb-24 pt-10 sm:pt-16">
      <h1 className="text-seccion">Dejar de recibir avisos</h1>
      <p className="mb-6 mt-3 max-w-texto text-medio">No te escribimos más para avisarte que se termina la bolsa. Tus pedidos siguen igual.</p>
      <BotonBaja token={(await params).token} />
    </div>
  );
}
