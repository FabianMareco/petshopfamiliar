import type { Metadata } from "next";
import Link from "next/link";
import { Apartado, DatosVendedor, Legal } from "@/componentes/publico/Legal";
import { pesos } from "@/lib/dominio/formato";
import { sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Términos y condiciones", description: "Cómo comprar, pagar, recibir y devolver en Pet Shop Family.", alternates: { canonical: "/terminos" } };

export default async function PaginaTerminos() {
  const s = await sitioPublico();
  return (
    <Legal titulo="Términos y condiciones" bajada="Cómo funciona una compra en esta página, de principio a fin.">
      <Apartado titulo="Quién vende"><DatosVendedor sitio={s} /></Apartado>
      <Apartado titulo="Precios">
        <p>Están en pesos argentinos y son el importe final. {s.textos.avisoPrecios}</p>
        <p>Si un precio cambió después de que hiciste el pedido, te avisamos y decidís si seguís.</p>
      </Apartado>
      <Apartado titulo="Pedidos">
        <p>Para pedir entrás con tu cuenta de Google. Cuando mandás el pedido te mostramos el total. Si hay algo para confirmar, como la disponibilidad o el envío, primero lo revisamos y te avisamos.</p>
        {s.minimoCompra && <p>El mínimo de compra es {pesos(s.minimoCompra)}.</p>}
      </Apartado>
      <Apartado titulo="Pago">
        <p>Se paga por transferencia y se sube el comprobante. Hay {s.plazoHoras} horas para hacerlo; después el pedido vence y no se cobra nada. El pago queda aprobado cuando comprobamos que entró el dinero.</p>
        {s.efectivo && <p>También se puede pagar en efectivo al recibir.</p>}
      </Apartado>
      <Apartado titulo="Entrega"><p>{s.textos.reparto} El precio del envío depende de la zona y lo ves antes de confirmar. <Link href="/envios" className="enlace">Ver zonas</Link></p></Apartado>
      <Apartado titulo="Cambios y devoluciones">
        <p>Tenés 10 días corridos para arrepentirte, desde que recibís el producto o desde que hacés la compra, lo último que ocurra. No hace falta dar un motivo y la devolución no te cuesta nada. <Link href="/arrepentimiento" className="enlace">Pedir la devolución</Link></p>
        <p>Si el producto llegó dañado, vencido o no es el que pediste, escribinos y lo resolvemos.</p>
      </Apartado>
      <Apartado titulo="Qué no hacemos"><p>No damos indicaciones veterinarias ni de ración. La calculadora solo divide los kilos de la bolsa por los gramos que escribís vos.</p></Apartado>
      <Apartado titulo="Si no llegamos a un acuerdo"><p>Podés reclamar ante la oficina de defensa del consumidor de tu municipio o en la Ventanilla Única Federal de Defensa del Consumidor.</p></Apartado>
    </Legal>
  );
}
