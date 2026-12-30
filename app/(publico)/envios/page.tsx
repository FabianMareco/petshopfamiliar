import type { Metadata } from "next";
import { BuscadorBarrio } from "@/componentes/publico/BuscadorBarrio";
import { pesos } from "@/lib/dominio/formato";
import { sitioPublico } from "@/lib/servidor/publico";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Envíos y formas de pago", description: "Envío sin cargo en Lomas del Mirador, San Justo, La Tablada, Tapiales y Ramos Mejía.", alternates: { canonical: "/envios" } };

export default async function PaginaEnvios() {
  const s = await sitioPublico();
  const retiros = [s.retiro.local && "en el local", s.retiro.feria && "en la feria"].filter(Boolean).join(" o ");
  return (
    <>
      <div className="contenedor grid gap-10 pb-16 pt-10 sm:pt-16 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1 className="text-seccion">Envíos y formas de pago</h1>
          <ul className="mt-8 divide-y divide-linea">
            {s.zonas.map((z) => (
              <li key={z.id} className="grid gap-x-6 py-4 sm:grid-cols-2">
                <span className="font-titulo text-medio font-bold">{z.barrio}</span>
                <span>{z.modo === "sin_cargo" ? "Sin cargo" : z.modo === "tarifa" && z.tarifa !== null ? pesos(z.tarifa) : (z.nota ?? s.textos.envioLejos)}</span>
              </li>
            ))}
            <li className="grid gap-x-6 py-4 sm:grid-cols-2"><span className="font-titulo text-medio font-bold">Más lejos</span><span>{s.textos.envioLejos}</span></li>
          </ul>
        </div>
        <div className="oscuro self-start rounded-grande bg-azul p-6 text-blanco sm:p-10"><BuscadorBarrio zonas={s.zonas} whatsapp={s.whatsapp} textoLejos={s.textos.envioLejos} /></div>
      </div>
      <div className="bg-blanco">
        <div className="contenedor grid gap-10 py-16 md:grid-cols-3">
          <section>
            <h2 className="text-grande">Cuándo llega</h2>
            <p className="mt-2">{s.textos.reparto}</p>
            {retiros && <p className="mt-2">También podés retirar {retiros}.</p>}
          </section>
          <section>
            <h2 className="text-grande">Cómo se paga</h2>
            <p className="mt-2">Por transferencia. Confirmás el pedido, transferís el monto exacto y subís el comprobante. Tenés {s.plazoHoras} horas.</p>
            {s.efectivo && <p className="mt-2">También en efectivo, cuando te lo llevamos.</p>}
          </section>
          <section>
            <h2 className="text-grande">{s.minimoCompra ? "Mínimo de compra" : "Sin mínimo de compra"}</h2>
            <p className="mt-2">{s.minimoCompra ? `Llevamos pedidos desde ${pesos(s.minimoCompra)}.` : "Pedí lo que necesites, aunque sea una sola bolsa."} {s.textos.avisoPrecios}</p>
          </section>
        </div>
      </div>
    </>
  );
}
