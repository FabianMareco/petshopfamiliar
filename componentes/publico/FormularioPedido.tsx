"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { accionCrearPedido } from "@/app/(publico)/finalizar/acciones";
import { WhatsApp } from "@/componentes/Iconos";
import { Campo, Casilla, Selector } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { carrito, resumen, useCarrito } from "@/lib/cliente/carrito";
import { buscarZona, calcularEnvio } from "@/lib/dominio/envio";
import { pesos } from "@/lib/dominio/formato";
import type { TipoEntrega } from "@/lib/dominio/tipos";
import { enlaceWa, mensajeCarrito } from "@/lib/dominio/whatsapp";
import type { SitioPublico } from "@/lib/servicios/publico";
import { nombreLinea, useCarritoAlDia } from "./VistaCarrito";

const OTRO = "otro";
type Inicial = { nombre: string; telefono: string; direccion: { barrio: string; direccion: string; referencia: string } | null; aceptaAvisos: boolean };

export function FormularioPedido({ sitio, inicial }: { sitio: SitioPublico; inicial: Inicial }) {
  const router = useRouter();
  const lineas = useCarrito();
  const { cargando } = useCarritoAlDia();
  const conocido = inicial.direccion ? buscarZona(sitio.zonas, inicial.direccion.barrio) : null;
  const [tipo, setTipo] = useState<TipoEntrega>("envio");
  const [zona, setZona] = useState(conocido?.barrio ?? (inicial.direccion?.barrio ? OTRO : ""));
  const [otro, setOtro] = useState(conocido ? "" : (inicial.direccion?.barrio ?? ""));
  const [hecho, setHecho] = useState(false);
  // La misma clave en cada reintento: un doble toque o un corte de conexión no crean dos pedidos.
  const [clave] = useState(() => crypto.randomUUID());
  const { enviando, error, campos, enviar } = useEnvio<{ id: string }>();

  const barrio = zona === OTRO ? otro : zona;
  const { total, aConsultar } = resumen(lineas);
  const envio = barrio || tipo !== "envio" ? calcularEnvio(sitio.zonas, tipo, barrio) : undefined;
  const nota = buscarZona(sitio.zonas, barrio)?.nota;
  const tipos = [["envio", "Que me lo lleven"], ...(sitio.retiro.local ? [["retiro_local", "Lo retiro en el local"]] : []), ...(sitio.retiro.feria ? [["retiro_feria", "Lo retiro en la feria"]] : [])] as [TipoEntrega, string][];

  if (hecho) return <p className="mt-8 text-medio" role="status">Guardamos tu pedido. Abriendo…</p>;
  if (lineas.length === 0) return <p className="mt-8 text-medio">{cargando ? "Buscando tu pedido…" : <>Tu carrito está vacío. <Link className="enlace" href="/productos">Ver productos</Link></>}</p>;

  return (
    <form
      noValidate className="mt-8 grid items-start gap-10 lg:grid-cols-[3fr_2fr] lg:gap-16"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const t = (k: string) => String(f.get(k) ?? "");
        enviar(
          () =>
            accionCrearPedido({
              clave,
              items: lineas.map(({ productoId, cantidad, porKilo }) => ({ productoId, cantidad, porKilo })),
              nombre: t("nombre"),
              telefono: t("telefono"),
              entrega: { tipo, barrio, direccion: t("direccion"), referencia: t("referencia"), franja: t("franja") },
              medio: t("medio") || "transferencia",
              aceptaAvisos: f.get("avisos") === "on",
            }),
          ({ id }) => {
            setHecho(true);
            carrito.vaciar();
            router.push(`/mis-pedidos/${id}`);
          },
        );
      }}
    >
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Tu nombre" name="nombre" autoComplete="name" defaultValue={inicial.nombre} error={campos.nombre} />
          <Campo etiqueta="Tu WhatsApp" name="telefono" type="tel" autoComplete="tel" placeholder="11 5555 5555" defaultValue={inicial.telefono} error={campos.telefono} />
        </div>
        {tipos.length > 1 && (
          <fieldset>
            <legend className="mb-2 font-bold">Entrega</legend>
            <div className="flex flex-wrap gap-2">
              {tipos.map(([v, n]) => <label key={v} className="chip min-h-12"><input type="radio" className="sr-only" name="tipo" checked={tipo === v} onChange={() => setTipo(v)} />{n}</label>)}
            </div>
          </fieldset>
        )}
        {tipo === "envio" && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Selector etiqueta="Barrio" value={zona} onChange={(e) => setZona(e.target.value)} error={zona === OTRO ? undefined : campos["entrega.barrio"]}>
                <option value="">Elegí tu barrio</option>
                {sitio.zonas.map((z) => <option key={z.id}>{z.barrio}</option>)}
                <option value={OTRO}>Otro barrio</option>
              </Selector>
              {zona === OTRO && <Campo etiqueta="¿Cuál?" value={otro} onChange={(e) => setOtro(e.target.value)} autoComplete="address-level3" error={campos["entrega.barrio"]} />}
            </div>
            {barrio.length > 2 && envio === null && <p className="rounded-medio bg-naranja-claro p-4">{nota ?? `Envío: ${sitio.textos.envioLejos.replace(/^T/, "t")}`} Hacé el pedido y te pasamos el total antes de que pagues.</p>}
            <Campo etiqueta="Calle y número" name="direccion" autoComplete="street-address" defaultValue={inicial.direccion?.direccion} error={campos["entrega.direccion"]} />
            <Campo etiqueta="Referencias" opcional name="referencia" defaultValue={inicial.direccion?.referencia} placeholder="Timbre, entre calles, portón…" error={campos["entrega.referencia"]} />
            <Selector etiqueta="¿Cuándo te queda mejor?" name="franja" ayuda={sitio.textos.reparto}>
              {sitio.franjas.map((f) => <option key={f}>{f}</option>)}
            </Selector>
          </>
        )}
        {sitio.efectivo && (
          <fieldset>
            <legend className="mb-2 font-bold">¿Cómo pagás?</legend>
            <div className="flex flex-wrap gap-2">
              <label className="chip min-h-12"><input type="radio" className="sr-only" name="medio" value="transferencia" defaultChecked />Transferencia</label>
              <label className="chip min-h-12"><input type="radio" className="sr-only" name="medio" value="efectivo" />Efectivo al recibir</label>
            </div>
          </fieldset>
        )}
        {!inicial.aceptaAvisos && <Casilla name="avisos">Quiero que me avisen por WhatsApp cuando se me esté por terminar la bolsa. Puedo darme de baja cuando quiera.</Casilla>}
      </div>

      <aside className="rounded-grande bg-blanco p-6 lg:sticky lg:top-24" aria-label="Resumen del pedido">
        <ul className="space-y-2">
          {lineas.map((l) => (
            <li key={`${l.productoId}${l.porKilo}`} className="flex justify-between gap-4">
              <span>{l.cantidad} × {nombreLinea(l)}</span>
              <span className="numeros whitespace-nowrap">{l.precio === null ? "a consultar" : pesos(l.precio * l.cantidad)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 border-t border-linea pt-4">
          <p className="flex justify-between gap-4"><span>Envío</span><span className="numeros text-right">{envio === undefined ? "Elegí tu barrio" : envio === null ? "A cotizar" : envio === 0 ? "Sin cargo" : pesos(envio)}</span></p>
          <p className="flex items-baseline justify-between gap-4 font-bold"><span>Total</span><span className="precio text-grande">{aConsultar || envio === null || envio === undefined ? "A confirmar" : pesos(total + envio)}</span></p>
        </div>
        <DatosVendedor sitio={sitio} />
        {error && (
          <p role="alert" className="mt-4 rounded-medio bg-rojo-claro p-3 font-bold text-rojo">
            {error.mensaje}
            {(error.codigo === "sin_base" || error.codigo === "interno" || error.codigo === "red") && <> <a className="enlace inline-flex items-center gap-1" href={enlaceWa(sitio.whatsapp, mensajeCarrito(lineas))}><WhatsApp className="size-4" /> Pedir por WhatsApp</a></>}
          </p>
        )}
        <button className="boton boton-azul mt-5 w-full" disabled={enviando || cargando}>{enviando ? "Guardando…" : "Confirmar pedido"}</button>
        <p className="mt-3 text-chico text-gris">Todavía no pagás nada. Usamos tus datos solo para entregarte el pedido. <Link className="enlace" href="/privacidad">Privacidad</Link> y <Link className="enlace" href="/terminos">términos</Link>.</p>
      </aside>
    </form>
  );
}
export function DatosVendedor({ sitio }: { sitio: Pick<SitioPublico, "vendedor"> }) {
  const v = sitio.vendedor;
  const datos = [v.razonSocial, v.cuit && `CUIT ${v.cuit}`, v.direccion, v.correo].filter(Boolean);
  if (datos.length === 0) return null;
  return <p className="mt-4 border-t border-linea pt-4 text-chico text-gris">Vende: {datos.join(" · ")}{v.dataFiscalUrl && <> · <a className="enlace" href={v.dataFiscalUrl} rel="noopener">Data Fiscal</a></>}</p>;
}
