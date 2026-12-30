"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { WhatsApp } from "@/componentes/Iconos";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { carrito, useCarrito } from "@/lib/cliente/carrito";
import { esNavegadorEmbebido, hayGoogle, ingresarConGoogle, mensajeDeGoogle, prepararGoogle } from "@/lib/cliente/google";
import { enlaceWa, mensajeCarrito } from "@/lib/dominio/whatsapp";

const nada = () => () => undefined;

export function IngresoGoogle({ whatsapp, conCarrito = false }: { whatsapp: string; conCarrito?: boolean }) {
  const router = useRouter();
  const lineas = useCarrito();
  const embebido = useSyncExternalStore(nada, () => esNavegadorEmbebido(navigator.userAgent), () => false);
  const [estado, setEstado] = useState<"quieto" | "entrando">("quieto");
  const [error, setError] = useState("");
  useEffect(() => {
    if (hayGoogle && !embebido) prepararGoogle().catch(() => undefined);
  }, [embebido]);
  const porWhatsapp = lineas.length > 0 ? enlaceWa(whatsapp, mensajeCarrito(lineas)) : enlaceWa(whatsapp, "Hola, quiero consultar por mi pedido.");

  return (
    <div className="space-y-6">
      {embebido ? (
        <div className="rounded-grande bg-naranja p-5 sm:p-6">
          <h2 className="text-grande">Abrí esta página en tu navegador</h2>
          <p className="mt-2">Google no permite ingresar desde acá adentro. Copiá el enlace y pegalo en Chrome o Safari{conCarrito ? ": tu pedido va incluido" : ""}.</p>
          <BotonCopiar className="boton mt-4 bg-tinta text-blanco" texto={() => `${window.location.origin}${conCarrito ? `/carrito?c=${carrito.aEnlace(lineas)}` : window.location.pathname}`}>Copiar enlace</BotonCopiar>
        </div>
      ) : hayGoogle ? (
        <div>
          <button
            type="button" className="boton boton-azul w-full sm:w-auto" disabled={estado === "entrando"}
            onClick={async () => {
              setError("");
              setEstado("entrando");
              try {
                await ingresarConGoogle();
                router.refresh();
              } catch (e) {
                setError(mensajeDeGoogle(e));
                setEstado("quieto");
              }
            }}
          >
            {estado === "entrando" ? "Abriendo Google…" : "Ingresar con Google"}
          </button>
          {error && <p role="alert" className="mt-3 font-bold text-rojo">{error}</p>}
        </div>
      ) : (
        <p>Por ahora los pedidos se toman por WhatsApp.</p>
      )}
      <div className="border-t border-linea pt-6">
        <p>¿No tenés cuenta de Google?</p>
        <a className="boton boton-borde mt-3" href={porWhatsapp}><WhatsApp className="size-5" /> Pedir por WhatsApp</a>
      </div>
    </div>
  );
}
export function BotonSalir() {
  const router = useRouter();
  return (
    <button type="button" className="enlace min-h-12" onClick={async () => { await fetch("/api/sesion", { method: "DELETE" }); router.refresh(); }}>Salir</button>
  );
}
