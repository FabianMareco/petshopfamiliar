"use client";
import { useState } from "react";
import { accionArrepentimiento } from "@/app/(publico)/acciones";
import { Tilde, WhatsApp } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { AreaTexto, Campo } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { enlaceWa } from "@/lib/dominio/whatsapp";

export function FormularioArrepentimiento({ whatsapp }: { whatsapp: string }) {
  const [codigo, setCodigo] = useState("");
  const { enviando, campos, error, enviar } = useEnvio<string>();
  if (codigo)
    return (
      <div role="status" className="animate-entrar self-start rounded-grande bg-blanco p-6 sm:p-10">
        <Tilde className="size-9 text-verde" />
        <h2 className="mt-2 text-grande">Recibimos tu pedido</h2>
        <p className="mt-3">Tu código es</p>
        <p className="precio my-1 select-all text-seccion">{codigo}</p>
        <p className="mb-5">Te contactamos para coordinar la devolución y el reintegro.</p>
        <div className="flex flex-wrap gap-2">
          <BotonCopiar texto={codigo}>Copiar código</BotonCopiar>
          <a className="boton boton-suave" href={enlaceWa(whatsapp, `Hola, quiero cancelar una compra. Mi código es ${codigo}.`)}><WhatsApp className="size-5" /> Escribir</a>
        </div>
      </div>
    );
  return (
    <form
      noValidate className="grid gap-5 self-start rounded-grande bg-blanco p-5 sm:p-10"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = Object.fromEntries(new FormData(e.currentTarget));
        enviar(() => accionArrepentimiento(datos), setCodigo);
      }}
    >
      <Campo etiqueta="Tu nombre" name="nombre" autoComplete="name" error={campos.nombre} />
      <Campo etiqueta="Teléfono o correo" name="contacto" autoComplete="tel" error={campos.contacto} />
      <Campo etiqueta="Número de pedido" opcional name="numeroPedido" autoComplete="off" placeholder="PSF-0001" error={campos.numeroPedido} ayuda="Está en Mis pedidos y en los mensajes que te mandamos." />
      <AreaTexto etiqueta="¿Querés contarnos algo?" opcional name="motivo" rows={3} error={campos.motivo} />
      {error && !Object.keys(campos).length && <p role="alert" className="font-bold text-rojo">{error.mensaje} <a className="enlace" href={enlaceWa(whatsapp, "Hola, quiero cancelar una compra.")}>Pedirlo por WhatsApp</a></p>}
      <button className="boton boton-azul justify-self-start" disabled={enviando}>{enviando ? "Enviando…" : "Cancelar mi compra"}</button>
    </form>
  );
}
