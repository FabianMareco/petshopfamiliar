"use client";
import { useEffect } from "react";

export default function Falla({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto max-w-hoja px-5 py-20">
      <h1 className="text-seccion">Algo falló de nuestro lado</h1>
      <p className="my-5 text-medio">Probá de nuevo. Si sigue igual, escribinos por WhatsApp y te ayudamos.</p>
      <button type="button" className="boton boton-azul" onClick={() => retry()}>Probar de nuevo</button>
    </main>
  );
}
