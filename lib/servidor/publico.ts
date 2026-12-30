import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { armarCatalogo, armarFerias, armarPortada, armarSitio } from "@/lib/servicios/publico";
import { obtenerAlmacen } from "./firebase";

/** Se renueva cuando algo cambia en el panel; la hora es solo por las fechas (ferias, reservas vencidas). */
const HORA = 3600;
export const ETIQUETA_CATALOGO = "catalogo";
export const ETIQUETA_SITIO = "sitio";

export const catalogoPublico = cache(
  unstable_cache(async () => armarCatalogo(await obtenerAlmacen(), new Date()), ["catalogo"], { tags: [ETIQUETA_CATALOGO, ETIQUETA_SITIO], revalidate: HORA }),
);
export const sitioPublico = cache(
  unstable_cache(async () => armarSitio(await obtenerAlmacen()), ["sitio"], { tags: [ETIQUETA_SITIO], revalidate: HORA }),
);
export const feriasPublicas = cache(
  unstable_cache(async () => armarFerias(await obtenerAlmacen(), new Date()), ["ferias"], { tags: [ETIQUETA_SITIO], revalidate: HORA }),
);
export const portadaPublica = cache(
  unstable_cache(async () => armarPortada(await obtenerAlmacen()), ["portada"], { tags: [ETIQUETA_SITIO], revalidate: HORA }),
);
