import Image from "next/image";
import { Bolsa, type TonoBolsa } from "@/componentes/Bolsa";

type Datos = { nombre: string; marca: string | null; categoria: string; especie: string | null; imagen: string | null };

export function tonoDe(p: Pick<Datos, "categoria" | "especie">): TonoBolsa {
  if (p.categoria === "piedras") return "gris";
  return p.especie === "perro" ? "azul" : p.especie === "gato" ? "naranja" : "tinta";
}
export function FotoProducto({ producto: p, tamano, prioridad, className = "" }: { producto: Datos; tamano: string; prioridad?: boolean; className?: string }) {
  if (p.imagen) {
    return <Image src={p.imagen} alt={p.nombre} fill sizes={tamano} preload={prioridad} className={`object-contain ${className}`} />;
  }
  return <Bolsa nivel={0.88} etiqueta={p.marca ?? p.nombre} tono={tonoDe(p)} contenido={p.categoria === "piedras" ? "piedras" : "alimento"} className={`absolute inset-0 m-auto h-full ${className}`} />;
}
