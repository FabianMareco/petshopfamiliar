"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { accionIngresar, accionOlvide } from "@/app/panel/acciones";
import { Campo } from "@/componentes/ui/Campo";
import { useEnvio } from "@/componentes/ui/useEnvio";
import { Falla } from "./contexto";

export function FormularioIngreso() {
  const router = useRouter();
  const formulario = useRef<HTMLFormElement>(null);
  const [enviado, setEnviado] = useState(false);
  const ingreso = useEnvio<{ rol: string }>();
  const olvido = useEnvio<void>();
  const valor = (k: string) => String(new FormData(formulario.current!).get(k) ?? "").trim();
  return (
    <form
      ref={formulario} noValidate className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        ingreso.enviar(() => accionIngresar({ correo: valor("correo"), clave: valor("clave") }), ({ rol }) => router.replace(rol === "reparto" ? "/panel/reparto" : "/panel"));
      }}
    >
      <Campo etiqueta="Correo" name="correo" type="email" autoComplete="username" autoCapitalize="none" error={ingreso.campos.correo ?? olvido.campos.correo} />
      <Campo etiqueta="Contraseña" name="clave" type="password" autoComplete="current-password" error={ingreso.campos.clave} />
      {!Object.keys(ingreso.campos).length && <Falla error={ingreso.error} />}
      <button className="boton boton-azul w-full" disabled={ingreso.enviando}>{ingreso.enviando ? "Entrando…" : "Entrar"}</button>
      <button type="button" className="enlace min-h-12" disabled={olvido.enviando} onClick={() => olvido.enviar(() => accionOlvide({ correo: valor("correo") }), () => setEnviado(true))}>Olvidé mi contraseña</button>
      {enviado && <p role="status">Si ese correo tiene acceso, le llega un mensaje para poner una nueva.</p>}
    </form>
  );
}
