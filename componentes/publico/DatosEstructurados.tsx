import { NOMBRE } from "@/lib/dominio/predeterminados";
import type { ProductoPublico, SitioPublico } from "@/lib/servicios/publico";
import { URL_SITIO } from "@/lib/url";

export function DatosEstructurados({ datos }: { datos: object }) {
  // Se escapa «<» para que un nombre de producto no pueda cerrar la etiqueta.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />;
}
export function datosProducto(p: ProductoPublico) {
  const disponibilidad = { en_stock: "InStock", por_pedido: "BackOrder", consultar: null }[p.disponibilidad];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.nombre} ${p.contenidoKg} kg`,
    ...(p.marca ? { brand: { "@type": "Brand", name: p.marca } } : {}),
    ...(p.imagen ? { image: new URL(p.imagen, URL_SITIO).href } : {}),
    weight: { "@type": "QuantitativeValue", value: p.contenidoKg, unitCode: "KGM" },
    ...(p.precio
      ? { offers: { "@type": "Offer", price: p.precio, priceCurrency: "ARS", url: `${URL_SITIO}/productos/${p.slug}`, ...(disponibilidad ? { availability: `https://schema.org/${disponibilidad}` } : {}) } }
      : {}),
  };
}
export function datosNegocio(s: SitioPublico) {
  const dias: Record<string, string[]> = {
    "Lunes a sábado": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    "Lunes a viernes": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    Sábados: ["Saturday"],
    Domingos: ["Sunday"],
  };
  return {
    "@context": "https://schema.org",
    "@type": "PetStore",
    name: NOMBRE,
    url: URL_SITIO,
    image: `${URL_SITIO}/opengraph-image.png`,
    telephone: `+${s.whatsapp}`,
    currenciesAccepted: "ARS",
    address: { "@type": "PostalAddress", ...(s.vendedor.direccion ? { streetAddress: s.vendedor.direccion } : {}), addressLocality: "Lomas del Mirador", addressRegion: "Buenos Aires", addressCountry: "AR" },
    areaServed: s.zonas.map((z) => z.barrio),
    sameAs: [`https://www.instagram.com/${s.instagram}/`],
    openingHoursSpecification: s.horarios.flatMap((h) => (dias[h.dias] ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: dias[h.dias], opens: h.desde, closes: h.hasta }] : [])),
  };
}
