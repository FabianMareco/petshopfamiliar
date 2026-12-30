"use client";
import { Flecha, Mas } from "@/componentes/Iconos";
import { capitalizar, fechaLarga, kg } from "@/lib/dominio/formato";
import { enlaceWa } from "@/lib/dominio/whatsapp";
import type { DatosDe } from "@/lib/panel/vistas";
import { AvisoKilo } from "../AvisoKilo";
import { Cabeza, Enlace, Falla, Grupo, useAccion } from "../contexto";
import { FilaDePedido } from "./Pedidos";

export function Hoy({ datos: d }: { datos: DatosDe<"hoy"> }) {
  const { hacer, enviando, error } = useAccion();
  const esperan = [...d.comprobantes, ...d.confirmar];
  const renglones: [number, string, string][] = [
    [d.preparar.length, d.preparar.length === 1 ? "pedido pago para preparar" : "pedidos pagos para preparar", "/pedidos?ver=pagado"],
    [d.entregas.length, d.entregas.length === 1 ? "entrega para hoy" : "entregas para hoy", "/reparto"],
    [d.sinDia, d.sinDia === 1 ? "envío sin día asignado" : "envíos sin día asignado", "/reparto"],
    [d.devoluciones.length, d.devoluciones.length === 1 ? "devolución de plata pendiente" : "devoluciones de plata pendientes", d.devoluciones.length === 1 ? `/pedidos/${d.devoluciones[0].id}` : "/pedidos?ver=devolver"],
    [d.avisar, d.avisar === 1 ? "cliente para avisar que se le termina la bolsa" : "clientes para avisar que se les termina la bolsa", "/clientes"],
    [d.pocoStock.length, d.pocoStock.length === 1 ? "producto con poco stock" : "productos con poco stock", "/compras"],
    [d.encargosPendientes, d.encargosPendientes === 1 ? "encargo para pedirle al proveedor" : "encargos para pedirle al proveedor", "/compras"],
    [d.encargosLlegados.length, d.encargosLlegados.length === 1 ? "encargo que llegó, para avisar" : "encargos que llegaron, para avisar", "/compras"],
  ];
  const conAlgo = renglones.filter(([n]) => n > 0);
  return (
    <>
      <Cabeza titulo="Hoy" bajada={capitalizar(fechaLarga(d.hoy))}>
        <Enlace a="/pedidos/nuevo" className="boton boton-azul"><Mas className="size-5" /> Cargar pedido</Enlace>
      </Cabeza>
      <Falla error={error} />

      <section aria-labelledby="esperan">
        <h2 id="esperan" className="text-grande">{esperan.length === 0 ? "Nadie espera respuesta" : esperan.length === 1 ? "Un pedido espera tu respuesta" : `${esperan.length} pedidos esperan tu respuesta`}</h2>
        {esperan.length > 0 && <ul className="mt-4 divide-y divide-linea rounded-grande bg-blanco px-5">{esperan.map((p) => <FilaDePedido key={p.id} p={p} />)}</ul>}
      </section>

      {d.arrepentimientos.length > 0 && (
        <Grupo titulo="Arrepentimientos" bajada="Hay que responder dentro de las 24 horas y devolver la plata.">
          <ul className="divide-y divide-linea">
            {d.arrepentimientos.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div><p className="font-bold">{a.nombre}, pedido {a.numeroPedido || "sin número"}</p><p className="text-gris">Código {a.codigo}. {a.contacto}{a.motivo && `. ${a.motivo}`}</p></div>
                <button type="button" className="boton boton-suave" disabled={enviando} onClick={() => hacer("resolverArrepentimiento", { id: a.id }, "Marcado como resuelto")}>Ya lo resolví</button>
              </li>
            ))}
          </ul>
        </Grupo>
      )}

      {conAlgo.length > 0 && (
        <ul className="mt-8 divide-y divide-linea border-y border-linea">
          {conAlgo.map(([n, texto, ruta]) => (
            <li key={texto}><Enlace a={ruta} className="group flex min-h-16 items-center gap-4 py-2"><span className="precio w-12 text-grande text-azul">{n}</span><span className="flex-1">{texto}</span><Flecha className="size-5 text-gris transition-transform group-hover:translate-x-1" /></Enlace></li>
          ))}
        </ul>
      )}
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <p><span className="precio block text-seccion">{d.semana.esta}</span>{d.semana.esta === 1 ? "pedido entregado" : "pedidos entregados"} esta semana. La anterior, {d.semana.anterior}.</p>
        {d.feria && <p><span className="font-titulo block text-grande font-bold">{d.feria.lugar}</span>Próxima feria: {fechaLarga(d.feria.fecha)}, de {d.feria.desde} a {d.feria.hasta} h. <Enlace a="/ferias" className="enlace">Ver ferias</Enlace></p>}
      </div>
      {d.pocoStock.length > 0 && <p className="mt-6 text-gris">Queda poco de {d.pocoStock.slice(0, 5).map((p) => `${p.nombre} ${kg(p.contenidoKg)} (${p.libres})`).join(", ")}.</p>}
      {d.encargosLlegados.map((e) => (
        <p key={e.id} className="mt-3"><a className="enlace" href={enlaceWa(e.contacto.telefono, `Hola, ${e.contacto.nombre.split(" ")[0]}. Ya llegó ${e.marca} ${e.tipo}. ¿Cuándo te lo llevamos?`)}>Avisarle a {e.contacto.nombre} que llegó {e.marca}</a></p>
      ))}

      {!d.kilo.habilitado && !d.kilo.oculto && <div className="mt-10"><AvisoKilo minimizable /></div>}

      {d.pendientes.length > 0 && (
        <section aria-labelledby="completar" className="mt-10 rounded-grande bg-blanco p-5 sm:p-8">
          <h2 id="completar" className="text-grande">Para completar</h2>
          <p className="mt-1 max-w-texto text-gris">Nada de esto frena la página. Abajo de cada cosa está lo que ve la gente mientras tanto.</p>
          <ul className="mt-4 divide-y divide-linea">
            {d.pendientes.map((p) => (
              <li key={p.clave} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div><h3 className="text-base">{p.titulo}</h3><p className="text-gris">Hoy se ve: {p.hoySeVe}</p></div>
                <div className="flex flex-wrap gap-2">
                  <Enlace a={p.ruta} className="boton boton-suave" aria-label={`Completar: ${p.titulo}`}>Completar</Enlace>
                  {p.sePuedeDejar && <button type="button" className="min-h-12 px-3 font-bold text-gris" aria-label={`Dejar así: ${p.titulo}`} disabled={enviando} onClick={() => hacer("dejarAsi", { clave: p.clave }, "Listo, queda así")}>Dejar así</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
