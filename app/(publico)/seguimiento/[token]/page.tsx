import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EstadoDelPedido } from "@/componentes/publico/EstadoPedido";
import { paraSeguimiento } from "@/lib/servicios/pedidoPublico";
import { obtenerAlmacen } from "@/lib/servidor/firebase";

export const metadata: Metadata = { title: "Seguimiento", robots: { index: false }, referrer: "no-referrer" };

export default async function PaginaSeguimiento({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{32}$/.test(token)) notFound();
  const [pedido] = await (await obtenerAlmacen()).listar("pedidos", { donde: [["token", "==", token]], limite: 1 });
  if (!pedido) notFound();
  const p = paraSeguimiento(pedido, new Date());
  return (
    <div className="contenedor pb-24 pt-10 sm:pt-16">
      <h1 className="mb-6 text-medio text-gris">Pedido {p.numero}{p.barrio && `, para ${p.barrio}`}</h1>
      <EstadoDelPedido estado={p.estado} historial={p.historial} fecha={p.fecha} />
    </div>
  );
}
