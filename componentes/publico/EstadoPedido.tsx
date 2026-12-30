import { Bolsa } from "@/componentes/Bolsa";
import { NIVEL_ESTADO, nombreParaCliente } from "@/lib/dominio/estados";
import { capitalizar, fechaHora, fechaLarga } from "@/lib/dominio/formato";
import type { EstadoPedido as Estado } from "@/lib/dominio/tipos";

const EXPLICACION: Record<Estado, string> = {
  a_confirmar: "Te escribimos por WhatsApp con el total cerrado.",
  esperando_pago: "Ya podés transferir. Cuando subas el comprobante, lo revisamos.",
  comprobante_enviado: "Recibimos tu comprobante. Lo revisamos y te avisamos.",
  pagado: "Ya vimos tu pago. Enseguida lo preparamos.",
  preparando: "Estamos armando tu pedido.",
  en_reparto: "Tu pedido va en camino.",
  entregado: "Ya lo tenés. Gracias por comprarnos.",
  vencido: "Pasó el plazo para transferir. Podés repetir el pedido o escribirnos.",
  cancelado: "Este pedido se canceló.",
  no_entregado: "No pudimos entregarlo. Te escribimos para coordinar otro momento.",
};
export function EstadoDelPedido({ estado, historial, fecha, compacto = false }: { estado: Estado; historial: { estado: Estado; fecha: string }[]; fecha: string | null; compacto?: boolean }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] items-center gap-5 sm:grid-cols-[10rem_1fr] sm:gap-10">
      <Bolsa nivel={NIVEL_ESTADO[estado]} className="w-full" />
      <div>
        <p className="font-titulo text-seccion font-bold" role="status">{nombreParaCliente(estado)}</p>
        <p className="mt-2 max-w-texto">{EXPLICACION[estado]}</p>
        {fecha && !["entregado", "cancelado", "vencido"].includes(estado) && <p className="mt-1 font-bold">{capitalizar(fechaLarga(fecha))}</p>}
        {!compacto && (
          <ol className="mt-4 space-y-1 text-chico text-gris">
            {historial.map((h, i) => <li key={i}>{fechaHora(h.fecha)}: {i === 0 ? "Recibido" : nombreParaCliente(h.estado)}</li>)}
          </ol>
        )}
      </div>
    </div>
  );
}
