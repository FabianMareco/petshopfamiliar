import Link from "next/link";
import { WhatsApp } from "@/componentes/Iconos";
import { enlaceWa, telefonoLegible } from "@/lib/dominio/whatsapp";
import type { SitioPublico } from "@/lib/servicios/publico";

const CREDITO = "Soluciones Digitales a Medida · Fabián Mareco, Full Stack Web Developer";
const URL_DESARROLLADOR = process.env.NEXT_PUBLIC_URL_DESARROLLADOR;

export function Pie({ sitio }: { sitio: SitioPublico }) {
  const { vendedor: v } = sitio;
  const datos = [v.razonSocial, v.cuit && `CUIT ${v.cuit}`, v.correo].filter(Boolean);
  return (
    <footer className="oscuro overflow-hidden border-t border-tinta-suave bg-tinta text-blanco">
      <div className="contenedor grid gap-10 pb-12 pt-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h2 className="text-medio">Horarios</h2>
          <ul className="mt-3 text-niebla">
            {sitio.horarios.map((h) => (
              <li key={h.dias}>{h.dias}, de {h.desde.replace(/^0|:00$/g, "")} a {h.hasta.replace(/^0|:00$/g, "")} h</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-medio">Escribinos</h2>
          <ul className="mt-3 space-y-1 text-niebla">
            <li>
              <a className="inline-flex min-h-11 items-center gap-2 hover:text-blanco" href={enlaceWa(sitio.whatsapp)}>
                <WhatsApp className="size-5" /> {telefonoLegible(sitio.whatsapp)}
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-11 items-center hover:text-blanco" href={`https://www.instagram.com/${sitio.instagram}/`} rel="noopener">
                Instagram: @{sitio.instagram}
              </a>
            </li>
            <li>{v.direccion ?? "Lomas del Mirador"}, La Matanza</li>
          </ul>
        </div>
        <div>
          <h2 className="text-medio">Envío sin cargo</h2>
          <p className="mt-3 text-niebla">
            {sitio.zonas.filter((z) => z.modo === "sin_cargo").map((z) => z.barrio).join(", ")}.{" "}
            <Link href="/envios" className="enlace text-blanco">Ver zonas</Link>
          </p>
        </div>
        <nav aria-label="Legales">
          <h2 className="text-medio">Tus derechos</h2>
          <ul className="mt-3 text-niebla">
            {[["/arrepentimiento", "Botón de arrepentimiento"], ["/terminos", "Términos y condiciones"], ["/privacidad", "Privacidad"]].map(([href, n]) => (
              <li key={href}><Link href={href} prefetch={false} className="inline-flex min-h-11 items-center hover:text-blanco">{n}</Link></li>
            ))}
            {v.dataFiscalUrl && <li><a className="inline-flex min-h-11 items-center hover:text-blanco" href={v.dataFiscalUrl} rel="noopener">Data Fiscal</a></li>}
          </ul>
        </nav>
      </div>
      <p className="whitespace-nowrap text-center font-titulo text-pie font-bold text-naranja" aria-hidden="true">Pet Shop Family</p>
      <div className="contenedor flex flex-wrap justify-between gap-x-8 gap-y-2 py-8 text-chico text-niebla">
        <p>{datos.length ? datos.join(" · ") : "Pet Shop Family"}</p>
        <p>
          Desarrollado por {URL_DESARROLLADOR ? <a className="enlace text-blanco" href={URL_DESARROLLADOR} rel="noopener">{CREDITO}</a> : CREDITO}
        </p>
      </div>
    </footer>
  );
}
