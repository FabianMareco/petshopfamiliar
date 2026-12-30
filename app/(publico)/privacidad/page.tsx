import type { Metadata } from "next";
import { Apartado, DatosVendedor, Legal } from "@/componentes/publico/Legal";
import { sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Privacidad", description: "Qué datos guardamos, para qué los usamos y cómo pedir que los borremos.", alternates: { canonical: "/privacidad" } };

export default async function PaginaPrivacidad() {
  const s = await sitioPublico();
  return (
    <Legal titulo="Privacidad" bajada="Qué datos guardamos, para qué los usamos y cómo pedir que los borremos.">
      <Apartado titulo="Quién es responsable"><DatosVendedor sitio={s} /></Apartado>
      <Apartado titulo="Qué guardamos">
        <ul className="list-disc space-y-2 pl-5">
          <li>Al entrar con Google: tu nombre y tu correo.</li>
          <li>Al hacer un pedido: tu teléfono, la dirección de entrega, lo que compraste y el comprobante de la transferencia.</li>
          <li>Si pedís que te avisemos: qué alimento compraste, cuándo, y los gramos por día que escribiste.</li>
          <li>Si buscás una marca que no tenemos: tu nombre, tu teléfono y lo que buscás.</li>
        </ul>
        <p>Son datos que nos das vos. Sin los del pedido no podemos entregarlo; los demás son opcionales.</p>
      </Apartado>
      <Apartado titulo="Para qué los usamos">
        <p>Para preparar, cobrar y entregar tus pedidos, y para responderte. No los vendemos ni los usamos para mandarte publicidad.</p>
        <p>El aviso de que se termina la bolsa llega solo si lo aceptaste, y cada mensaje trae un enlace para dejar de recibirlo.</p>
      </Apartado>
      <Apartado titulo="Cuánto tiempo"><p>Los comprobantes se borran a los {s.diasGuardaComprobantes} días de cerrado el pedido. Los pedidos se conservan mientras haya una obligación legal o contable.</p></Apartado>
      <Apartado titulo="Quién más interviene">
        <p>La página usa servicios de Google (ingreso y base de datos), Cloudinary (fotos y comprobantes) y Netlify (alojamiento). Pueden guardar la información en servidores fuera del país. Los comprobantes son privados: los ven quien los subió y la familia.</p>
      </Apartado>
      <Apartado titulo="Cookies"><p>Usamos una sola, para mantener tu sesión abierta. El carrito se guarda en tu propio dispositivo. No hay cookies de publicidad ni de seguimiento.</p></Apartado>
      <Apartado titulo="Tus derechos">
        <p>Podés pedir ver, corregir o borrar tus datos escribiéndonos por WhatsApp{s.vendedor.correo && ` o a ${s.vendedor.correo}`}. El acceso es gratuito cada seis meses, según el artículo 14 de la Ley 25.326.</p>
        <p>La Agencia de Acceso a la Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y reclamos de quienes resulten afectados en sus derechos por incumplimiento de las normas de protección de datos personales.</p>
      </Apartado>
    </Legal>
  );
}
