import Link from "next/link";

export default function NoExiste() {
  return (
    <main className="mx-auto max-w-hoja px-5 py-20">
      <h1 className="text-seccion">Eso ya no está</h1>
      <p className="my-5 text-medio">Puede que lo hayan borrado desde otro celular.</p>
      <Link href="/panel" className="boton boton-azul">Volver a Hoy</Link>
    </main>
  );
}
