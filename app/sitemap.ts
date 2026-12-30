import type { MetadataRoute } from "next";
import { catalogoPublico } from "@/lib/servidor/publico";
import { URL_SITIO } from "@/lib/url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { productos } = await catalogoPublico();
  return [
    ...["", "/productos", "/envios", "/ferias", "/nosotros", "/terminos", "/privacidad", "/arrepentimiento"].map((r) => ({ url: `${URL_SITIO}${r}` })),
    ...productos.map((p) => ({ url: `${URL_SITIO}/productos/${p.slug}` })),
  ];
}
