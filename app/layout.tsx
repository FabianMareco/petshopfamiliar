import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Familjen_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { NOMBRE } from "@/lib/dominio/predeterminados";
import { URL_SITIO } from "@/lib/url";
import "./globals.css";

const titulo = Familjen_Grotesk({ subsets: ["latin"], weight: "700", variable: "--fuente-titulo", display: "swap" });
const texto = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: ["400", "700"], variable: "--fuente-texto", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: { default: `${NOMBRE}: alimento para perros y gatos en Lomas del Mirador`, template: `%s | ${NOMBRE}` },
  description:
    "Alimento para perros y gatos y piedras sanitarias, en tu casa. Envío sin cargo en Lomas del Mirador, San Justo, La Tablada, Tapiales y Ramos Mejía.",
  openGraph: { type: "website", locale: "es_AR", siteName: NOMBRE },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#f5f6fa" };

export default function LayoutRaiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className={`${titulo.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
