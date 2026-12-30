import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Atras, WhatsApp } from "@/componentes/Iconos";
import { CancelarPedido, RepetirPedido, SubirComprobante } from "@/componentes/publico/AccionesPedido";
import { EstadoDelPedido } from "@/componentes/publico/EstadoPedido";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { fechaHora, kg, pesos } from "@/lib/dominio/formato";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import { leerSitio } from "@/lib/servicios/contexto";
import { paraCliente } from "@/lib/servicios/pedidoPublico";
import { obtenerAlmacen } from "@/lib/servidor/firebase";
import { sesionCliente } from "@/lib/servidor/sesion";
import { URL_SITIO } from "@/lib/url";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

export default async function PaginaPedido({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, sesion] = await Promise.all([params, sesionCliente()]);
  if (!sesion) redirect("/mis-pedidos");
  if (!/^[\w-]{1,80}$/.test(id)) notFound();
  const a = await obtenerAlmacen();
  const [pedido, sitio] = await Promise.all([a.leer("pedidos", id), leerSitio(a)]);
  // Un pedido ajeno y uno que no existe se responden igual.
  if (!pedido || pedido.clienteId !== sesion.uid) notFound();
  const p = paraCliente(pedido, sitio, new Date());
  const transferir = p.estado === "esperando_pago" && p.medio === "transferencia" && p.total !== null;
  return (
    <div className="contenedor pb-24 pt-4">
      <Link href="/mis-pedidos" className="enlace inline-flex min-h-12 items-center gap-2"><Atras className="size-5" /> Mis pedidos</Link>
      <h1 className="mb-6 mt-2 text-medio text-gris">Pedido {p.numero}</h1>
      <EstadoDelPedido estado={p.estado} historial={p.historial} fecha={p.entrega.fecha} />

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[3fr_2fr] lg:gap-12">
        <div className="space-y-6">
          {p.motivoRechazo && <p role="alert" className="rounded-medio bg-rojo-claro p-4 text-rojo"><strong>No pudimos aprobar el comprobante.</strong> {p.motivoRechazo}</p>}
          {transferir && (
            <section className="rounded-grande bg-blanco p-5 sm:p-8" aria-labelledby="transferir">
              <h2 id="transferir" className="text-grande">Transferí el monto exacto</h2>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="precio text-seccion">{pesos(p.total!)}</p>
                <BotonCopiar texto={String(p.total)}>Copiar monto</BotonCopiar>
              </div>
              {p.transferencia ? (
                <dl className="mt-4 border-t border-linea pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><dt className="text-chico text-gris">Alias</dt><dd className="break-all text-medio font-bold">{p.transferencia.alias}</dd></div><BotonCopiar texto={p.transferencia.alias}>Copiar alias</BotonCopiar></div>
                  <div className="mt-3"><dt className="text-chico text-gris">Titular</dt><dd className="text-medio font-bold">{p.transferencia.titular}</dd></div>
                </dl>
              ) : (
                <div className="mt-4 border-t border-linea pt-4">
                  <p>Te pasamos los datos para transferir por WhatsApp.</p>
                  <a className="boton boton-borde mt-3" href={enlaceWa(sitio.whatsapp, `Hola, ¿me pasan los datos para transferir el pedido ${p.numero}?`)}><WhatsApp className="size-5" /> Pedir los datos</a>
                </div>
              )}
              {p.venceEl && <p className="mt-4">Te guardamos el pedido hasta el <strong>{fechaHora(p.venceEl)} h</strong>.</p>}
              <div className="mt-6"><SubirComprobante pedidoId={p.id} /></div>
            </section>
          )}
          {p.estadoPago === "reintegro_pendiente" && <p className="rounded-medio bg-naranja-claro p-4">Te estamos devolviendo la plata. Si pasaron más de dos días, escribinos.</p>}
          {p.estadoPago === "reintegrado" && <p className="rounded-medio bg-verde-claro p-4">Ya te devolvimos la plata.</p>}
          <div className="flex flex-wrap items-center gap-3">
            {["entregado", "vencido", "cancelado"].includes(p.estado) && <RepetirPedido items={p.items} />}
            <a className="boton boton-borde" href={enlaceWa(sitio.whatsapp, `Hola, consulto por el pedido ${p.numero}.`)}><WhatsApp className="size-5" /> Escribir por este pedido</a>
            <BotonCopiar texto={`${URL_SITIO}/seguimiento/${p.token}`}>Copiar seguimiento</BotonCopiar>
          </div>
          {["a_confirmar", "esperando_pago"].includes(p.estado) && <CancelarPedido id={p.id} />}
        </div>
        <section className="rounded-grande bg-blanco p-5 sm:p-6" aria-labelledby="detalle">
          <h2 id="detalle" className="text-grande">Detalle</h2>
          <ul className="mt-4 space-y-2">
            {p.items.map((i) => (
              <li key={`${i.productoId}${i.porKilo}`} className="flex justify-between gap-4"><span>{i.cantidad} {i.porKilo ? "kg sueltos de" : "×"} {i.nombre}{i.porKilo ? "" : ` ${kg(i.contenidoKg)}`}</span><span className="numeros whitespace-nowrap">{i.precio === null ? "a confirmar" : pesos(i.precio * i.cantidad)}</span></li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-linea pt-4">
            <p className="flex justify-between"><span>Envío</span><span>{p.envio === null ? "Te lo cotizamos" : p.envio === 0 ? "Sin cargo" : pesos(p.envio)}</span></p>
            <p className="flex items-baseline justify-between font-bold"><span>Total</span><span className="precio text-grande">{p.total === null ? "A confirmar" : pesos(p.total)}</span></p>
          </div>
          <p className="mt-4 border-t border-linea pt-4 text-gris">{p.entrega.tipo === "envio" ? `${p.entrega.direccion}, ${p.entrega.barrio}` : p.entrega.tipo === "retiro_local" ? "Retirás en el local" : "Retirás en la feria"}</p>
        </section>
      </div>
    </div>
  );
}
