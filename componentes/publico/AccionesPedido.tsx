"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { accionAvisos, accionCancelarMio, accionComprobante } from "@/app/(publico)/finalizar/acciones";
import { Subir } from "@/componentes/Iconos";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { carrito } from "@/lib/cliente/carrito";
import { achicarFoto } from "@/lib/cliente/fotos";
import type { ItemPedido } from "@/lib/dominio/tipos";
import type { ProductoPublico } from "@/lib/servicios/publico";

export function SubirComprobante({ pedidoId }: { pedidoId: string }) {
  const { enviando, error, enviar, setError } = useEnvio<void>();
  return (
    <div>
      <label className={`boton boton-azul w-full sm:w-auto ${enviando ? "pointer-events-none opacity-55" : ""}`}>
        <Subir className="size-5" /> {enviando ? "Subiendo…" : "Subir comprobante"}
        <input
          type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={enviando}
          onChange={async (e) => {
            const elegido = e.target.files?.[0];
            e.target.value = "";
            if (!elegido) return;
            const archivo = await achicarFoto(elegido);
            // Netlify corta los envíos cerca de los 4,5 MB; las fotos ya salen más chicas.
            if (archivo.size > 4.3 * 1024 * 1024) {
              setError({ mensaje: "El archivo es muy pesado. Sacale una captura de pantalla y subí esa.", codigo: "archivo", campos: {} });
              return;
            }
            const f = new FormData();
            f.set("pedidoId", pedidoId);
            f.set("archivo", archivo);
            enviar(() => accionComprobante(f), () => undefined);
          }}
        />
      </label>
      <p className="mt-2 text-chico text-gris">Foto, captura o PDF. Solo lo vemos nosotros.</p>
      {error && <p role="alert" className="mt-3 rounded-medio bg-rojo-claro p-3 font-bold text-rojo">{error.mensaje}</p>}
    </div>
  );
}
export function RepetirPedido({ items, className = "boton boton-azul" }: { items: Pick<ItemPedido, "productoId" | "cantidad" | "porKilo">[]; className?: string }) {
  const router = useRouter();
  const [estado, setEstado] = useState<"" | "cargando" | "nada" | "falla">("");
  return (
    <div>
      <button
        type="button" className={className} disabled={estado === "cargando"}
        onClick={async () => {
          setEstado("cargando");
          try {
            const productos = (await (await fetch("/api/catalogo")).json()) as ProductoPublico[];
            const codigo = items.map((i) => `${i.productoId}${i.porKilo ? "~kg" : ""}:${Math.min(50, i.cantidad)}`).join(",");
            if (carrito.desdeEnlace(codigo, productos)) router.push("/carrito");
            else setEstado("nada");
          } catch {
            setEstado("falla");
          }
        }}
      >
        Repetir pedido
      </button>
      {estado === "nada" && <p role="alert" className="mt-2">Esos productos ya no están en la lista. Escribinos y te ayudamos.</p>}
      {estado === "falla" && <p role="alert" className="mt-2">No pudimos cargarlo. Probá de nuevo.</p>}
    </div>
  );
}
export function CancelarPedido({ id }: { id: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const { enviando, error, enviar } = useEnvio<void>();
  return (
    <>
      <button type="button" className="enlace min-h-12" onClick={() => dialogo.current?.showModal()}>Cancelar pedido</button>
      <dialog ref={dialogo} className="m-auto w-[calc(100%-2rem)] max-w-hoja rounded-grande bg-blanco p-6 text-tinta">
        <h2 className="text-grande">¿Cancelamos el pedido?</h2>
        <p className="mt-2">Si ya transferiste, no lo canceles: escribinos y lo vemos.</p>
        {error && <p role="alert" className="mt-3 font-bold text-rojo">{error.mensaje}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="boton boton-rojo" disabled={enviando} onClick={() => enviar(() => accionCancelarMio({ id }), () => dialogo.current?.close())}>Sí, cancelar</button>
          <button type="button" className="boton boton-suave" onClick={() => dialogo.current?.close()}>Volver</button>
        </div>
      </dialog>
    </>
  );
}
export function PreferenciaAvisos({ activo }: { activo: boolean }) {
  const { enviando, error, enviar } = useEnvio<void>();
  return (
    <div>
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" className="size-6 accent-azul" checked={activo} disabled={enviando} onChange={(e) => { const v = e.target.checked; enviar(() => accionAvisos(v), () => undefined); }} />
        Avisame por WhatsApp cuando se me esté por terminar la bolsa
      </label>
      {error && <p role="alert" className="font-bold text-rojo">{error.mensaje}</p>}
    </div>
  );
}
