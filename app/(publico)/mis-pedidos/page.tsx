import type { Metadata } from "next";
import Link from "next/link";
import { PreferenciaAvisos, RepetirPedido } from "@/componentes/publico/AccionesPedido";
import { BotonSalir, IngresoGoogle } from "@/componentes/publico/IngresoGoogle";
import { estadoEfectivo, nombreParaCliente } from "@/lib/dominio/estados";
import { fechaCorta, fechaLocal, pesos } from "@/lib/dominio/formato";
import { obtenerAlmacen } from "@/lib/servidor/firebase";
import { sitioPublico } from "@/lib/servidor/publico";
import { sesionCliente } from "@/lib/servidor/sesion";

export const metadata: Metadata = { title: "Mis pedidos", robots: { index: false } };

export default async function PaginaMisPedidos() {
  const [sesion, sitio] = await Promise.all([sesionCliente(), sitioPublico()]);
  if (!sesion) {
    return (
      <div className="contenedor pb-24 pt-10 sm:pt-16">
        <h1 className="text-seccion">Mis pedidos</h1>
        <p className="mb-6 mt-3 max-w-texto text-medio">Entrá con la cuenta que usaste al comprar.</p>
        <div className="max-w-texto"><IngresoGoogle whatsapp={sitio.whatsapp} /></div>
      </div>
    );
  }
  const a = await obtenerAlmacen();
  const [pedidos, cliente] = await Promise.all([a.listar("pedidos", { donde: [["clienteId", "==", sesion.uid]] }), a.leer("clientes", sesion.uid)]);
  const ahora = new Date();
  pedidos.sort((x, y) => y.creadoEl.localeCompare(x.creadoEl));
  return (
    <div className="contenedor pb-24 pt-10 sm:pt-16">
      <h1 className="text-seccion">Mis pedidos</h1>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-gris">Entraste como {sesion.email}. <BotonSalir /></p>
      {pedidos.length === 0 ? (
        <div className="mt-8"><p className="text-medio">Todavía no hiciste ningún pedido.</p><Link href="/productos" className="boton boton-azul mt-5">Ver productos</Link></div>
      ) : (
        <ul className="mt-8 max-w-panel divide-y divide-linea border-y border-linea">
          {pedidos.map((p) => (
            <li key={p.id} className="grid gap-4 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="text-chico text-gris">{p.numero} · {fechaCorta(fechaLocal(p.creadoEl))}</p>
                <h2 className="mt-1 text-grande"><Link className="underline decoration-linea underline-offset-4" href={`/mis-pedidos/${p.id}`}>{nombreParaCliente(estadoEfectivo(p, ahora))}</Link></h2>
                <p className="mt-1">{p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}</p>
                <p className="numeros">{p.total === null ? "Total a confirmar" : pesos(p.total)}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={`/mis-pedidos/${p.id}`} className="boton boton-suave">Ver</Link>
                <RepetirPedido items={p.items.map(({ productoId, cantidad, porKilo }) => ({ productoId, cantidad, porKilo }))} className="boton boton-borde" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {cliente && <div className="mt-8"><PreferenciaAvisos activo={cliente.aceptaAvisos} /></div>}
    </div>
  );
}
