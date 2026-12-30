import type { MetadataRoute } from "next";
import { URL_SITIO } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/panel", "/demo", "/carrito", "/finalizar", "/mis-pedidos", "/seguimiento/", "/baja/"] },
    sitemap: `${URL_SITIO}/sitemap.xml`,
  };
}
