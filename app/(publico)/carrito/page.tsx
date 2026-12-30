import type { Metadata } from "next";
import { Suspense } from "react";
import { VistaCarrito } from "@/componentes/publico/VistaCarrito";
import { sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

export default async function PaginaCarrito() {
  const s = await sitioPublico();
  return (
    <div className="contenedor min-h-96 pb-24 pt-10 sm:pt-16">
      <h1 className="text-seccion">Tu pedido</h1>
      <Suspense><VistaCarrito whatsapp={s.whatsapp} minimo={s.minimoCompra} avisoPrecios={s.textos.avisoPrecios} /></Suspense>
    </div>
  );
}
