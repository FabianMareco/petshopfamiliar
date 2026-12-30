import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormularioIngreso } from "@/componentes/panel/FormularioIngreso";
import { sesionPanel } from "@/lib/servidor/sesion";

export const metadata: Metadata = { title: "Entrar al panel", robots: { index: false, follow: false } };

export default async function PaginaIngresar() {
  if (await sesionPanel()) redirect("/panel");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-hoja flex-col justify-center px-6 py-12">
      <p className="font-titulo text-medio font-bold text-azul">Pet Shop Family</p>
      <h1 className="mb-8 mt-1 text-seccion">Entrar al panel</h1>
      <FormularioIngreso />
    </main>
  );
}
