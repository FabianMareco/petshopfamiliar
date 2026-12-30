import type { NextConfig } from "next";

const conEmulador = Boolean(process.env.NEXT_PUBLIC_EMULADOR_AUTH);
const esDev = process.env.NODE_ENV === "development";
const emulador = conEmulador ? " http://127.0.0.1:9099 http://localhost:9099" : "";

// Las páginas públicas son estáticas, así que no se puede usar un nonce por visita.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://apis.google.com${esDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://api.cloudinary.com",
  "font-src 'self'",
  `connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com${emulador}${esDev ? " ws:" : ""}`,
  `frame-src 'self' https://*.firebaseapp.com${emulador}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  images: { loader: "custom", loaderFile: "./lib/imagenes.ts" },
  experimental: { serverActions: { bodySizeLimit: "6mb" }, agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // El ingreso con Google abre una ventana: con "same-origin" a secas no puede responder.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      ...["/panel/:path*", "/demo/:path*"].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
    ];
  },
};

export default config;
