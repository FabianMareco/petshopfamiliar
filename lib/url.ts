/** En Netlify, URL es el dominio principal del sitio. */
export const URL_SITIO = (process.env.NEXT_PUBLIC_URL_SITIO || process.env.URL || "http://localhost:3000").replace(/\/$/, "");
