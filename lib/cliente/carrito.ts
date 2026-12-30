"use client";
import { useSyncExternalStore } from "react";
import type { ProductoPublico } from "@/lib/servicios/publico";

export interface LineaCarrito {
  productoId: string;
  porKilo: boolean;
  cantidad: number;
  /** Copia para mostrar. El precio que vale es el del servidor. */
  nombre: string;
  slug: string;
  marca: string | null;
  categoria: string;
  especie: string | null;
  contenidoKg: number;
  precio: number | null;
  imagen: string | null;
}
const CLAVE = "psf-carrito";
const VACIO: LineaCarrito[] = [];
let actual: LineaCarrito[] | null = null;
const oyentes = new Set<() => void>();

function leer(): LineaCarrito[] {
  if (actual) return actual;
  try {
    const crudo: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    actual = Array.isArray(crudo) ? (crudo as LineaCarrito[]).filter((l) => l && typeof l.productoId === "string" && l.cantidad > 0) : VACIO;
  } catch {
    actual = VACIO;
  }
  return actual;
}
function escribir(lineas: LineaCarrito[]) {
  actual = lineas;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lineas));
  } catch {
    // Navegación privada sin almacenamiento: el carrito dura lo que dura la página.
  }
  oyentes.forEach((f) => f());
}
function suscribir(f: () => void) {
  oyentes.add(f);
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE) return;
    actual = null;
    f();
  };
  window.addEventListener("storage", otraPestana);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", otraPestana);
  };
}

const misma = (l: { productoId: string; porKilo: boolean }, id: string, porKilo: boolean) => l.productoId === id && l.porKilo === porKilo;

export function aLinea(p: ProductoPublico, porKilo: boolean, cantidad: number): LineaCarrito {
  return {
    productoId: p.id, porKilo, cantidad, nombre: p.nombre, slug: p.slug, marca: p.marca, categoria: p.categoria,
    especie: p.especie, contenidoKg: p.contenidoKg, precio: porKilo ? (p.precioKilo ?? null) : p.precio, imagen: p.imagen,
  };
}
export const carrito = {
  poner(p: ProductoPublico, cantidad: number, porKilo = false) {
    const resto = leer();
    const i = resto.findIndex((l) => misma(l, p.id, porKilo));
    const n = Math.min(50, Math.max(0, cantidad));
    if (i < 0) return n > 0 && escribir([...resto, aLinea(p, porKilo, n)]);
    escribir(n === 0 ? resto.filter((_, k) => k !== i) : resto.map((l, k) => (k === i ? aLinea(p, porKilo, n) : l)));
  },
  cambiar(id: string, porKilo: boolean, cantidad: number) {
    const n = Math.min(50, cantidad);
    escribir(n <= 0 ? leer().filter((l) => !misma(l, id, porKilo)) : leer().map((l) => (misma(l, id, porKilo) ? { ...l, cantidad: n } : l)));
  },
  vaciar: () => escribir([]),
  /** Actualiza precios y saca lo que dejó de venderse. Devuelve si algo cambió. */
  actualizar(productos: ProductoPublico[], base = leer()): boolean {
    const nuevo = base.flatMap((l) => {
      const p = productos.find((x) => x.id === l.productoId);
      return !p || (l.porKilo && !p.precioKilo) ? [] : [aLinea(p, l.porKilo, l.cantidad)];
    });
    const cambio = nuevo.length !== base.length || nuevo.some((l, i) => l.precio !== base[i].precio);
    escribir(nuevo);
    return cambio;
  },
  /** Para que el carrito no se pierda al pasar del navegador de Instagram al del teléfono. */
  aEnlace(lineas: LineaCarrito[]): string {
    return lineas.map((l) => `${l.productoId}${l.porKilo ? "~kg" : ""}:${l.cantidad}`).join(",");
  },
  desdeEnlace(codigo: string, productos: ProductoPublico[]) {
    const lineas = codigo.split(",").slice(0, 40).flatMap((t) => {
      const m = /^([\w-]{1,80})(~kg)?:(\d{1,2})$/.exec(t);
      const p = m && productos.find((x) => x.id === m[1]);
      const n = m ? Number(m[3]) : 0;
      return p && n > 0 && n <= 50 && (!m[2] || p.precioKilo) ? [aLinea(p, Boolean(m[2]), n)] : [];
    });
    if (lineas.length) escribir(lineas);
    return lineas.length > 0;
  },
};
export function useCarrito(): LineaCarrito[] {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}
export function resumen(lineas: LineaCarrito[]) {
  return {
    unidades: lineas.reduce((n, l) => n + (l.porKilo ? 1 : l.cantidad), 0),
    total: lineas.reduce((n, l) => n + (l.precio ?? 0) * l.cantidad, 0),
    aConsultar: lineas.some((l) => l.precio === null),
  };
}
