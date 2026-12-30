import { capitalizar, fechaLarga } from "@/lib/dominio/formato";
import type { FeriaPublica } from "@/lib/servicios/publico";

const h = (x: string) => x.replace(/^0/, "").replace(/:00$/, "");
export function DatosFeria({ feria: f }: { feria: FeriaPublica }) {
  return (
    <>
      <p className="font-titulo text-seccion font-bold">{capitalizar(fechaLarga(f.fecha))}</p>
      <p className="mt-2 text-medio">De {h(f.desde)} a {h(f.hasta)} h, en {f.lugar}{f.direccion ? `, ${f.direccion}` : ""}.</p>
      {f.nota && <p className="mt-1">{f.nota}</p>}
    </>
  );
}
