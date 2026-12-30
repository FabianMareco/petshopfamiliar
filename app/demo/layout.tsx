import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Demo } from "./Demo";

export const metadata: Metadata = { title: "Panel de demostración", description: "El panel de gestión con datos inventados.", robots: { index: false, follow: false } };

/** El panel vive en el layout para no perder los datos al pasar de una pantalla a otra. */
export default function LayoutDemo({ children }: { children: ReactNode }) {
  return <Suspense>{children}<Demo /></Suspense>;
}
