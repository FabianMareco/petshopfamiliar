"use client";
import { useState } from "react";
import { accionEncargo } from "@/app/(publico)/acciones";
import { Tilde, WhatsApp } from "@/componentes/Iconos";
import { Campo, leerDecimal } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { enlaceWa } from "@/lib/dominio/whatsapp";

export function FormularioEncargo({ whatsapp }: { whatsapp: string }) {
  const [enviado, setEnviado] = useState(false);
  const [pedido, setPedido] = useState("");
  const { enviando, campos, error, enviar } = useEnvio<void>();
  if (enviado) {
    return (
      <div className="animate-entrar rounded-grande bg-blanco p-6 sm:p-8" role="status">
        <Tilde className="size-9 text-verde" />
        <p className="mt-2 font-titulo text-grande font-bold">Ya lo anotamos</p>
        <p className="mt-1">Averiguamos el precio y te escribimos por WhatsApp.</p>
        <button type="button" className="enlace mt-3 min-h-11" onClick={() => setEnviado(false)}>Pedir otro</button>
      </div>
    );
  }
  return (
    <form
      noValidate className="grid gap-4 rounded-grande bg-blanco p-5 sm:grid-cols-2 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const kilos = String(f.get("kilos") ?? "");
        setPedido(`Hola, estoy buscando ${f.get("marca")} (${f.get("tipo")}${kilos ? `, ${kilos} kg` : ""}). ¿Lo consiguen?`);
        enviar(() => accionEncargo({ marca: f.get("marca"), tipo: f.get("tipo"), contenidoKg: leerDecimal(kilos), nombre: f.get("nombre"), telefono: f.get("telefono") }), () => setEnviado(true));
      }}
    >
      <Campo etiqueta="Marca" name="marca" error={campos.marca} autoComplete="off" />
      <Campo etiqueta="Para quién" name="tipo" placeholder="Perro adulto, gatito…" error={campos.tipo} autoComplete="off" />
      <Campo etiqueta="Kilos" opcional name="kilos" inputMode="decimal" error={campos.contenidoKg} autoComplete="off" />
      <Campo etiqueta="Tu nombre" name="nombre" autoComplete="given-name" error={campos.nombre} />
      <div className="sm:col-span-2"><Campo etiqueta="Tu WhatsApp" name="telefono" type="tel" autoComplete="tel" placeholder="11 5555 5555" error={campos.telefono} ayuda="Lo usamos solo para responderte por este pedido." /></div>
      {error && !Object.keys(campos).length && (
        <p role="alert" className="font-bold text-rojo sm:col-span-2">
          {error.mensaje} <a className="enlace inline-flex items-center gap-1" href={enlaceWa(whatsapp, pedido)}><WhatsApp className="size-4" /> Mandarlo por WhatsApp</a>
        </p>
      )}
      <button className="boton boton-azul sm:col-span-2 sm:justify-self-start" disabled={enviando}>{enviando ? "Enviando…" : "Pedir que lo consigan"}</button>
    </form>
  );
}
