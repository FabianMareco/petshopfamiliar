import { randomUUID } from "node:crypto";
import { AlmacenMemoria } from "@/lib/almacen/memoria";
import type { Almacen } from "@/lib/almacen/tipos";
import { SITIO_INICIAL } from "@/lib/dominio/predeterminados";
import type { Producto, Sitio } from "@/lib/dominio/tipos";
import type { Actor, Ctx } from "@/lib/servicios/contexto";
import { pedidoWeb, type PedidoWeb } from "@/lib/servicios/esquemas";
import { crearPedidoWeb } from "@/lib/servicios/pedidos";

export const AHORA = new Date("2026-12-30T15:00:00Z");
export const DUENO: Actor = { uid: "dueno-1", nombre: "Administración", rol: "dueno" };
export const REPARTO: Actor = { uid: "reparto-1", nombre: "Reparto", rol: "reparto" };
export const ANA: Actor = { uid: "ana", nombre: "Ana", rol: "cliente" };
export const BETO: Actor = { uid: "beto", nombre: "Beto", rol: "cliente" };

/** Con FIRESTORE_EMULATOR_HOST las mismas pruebas corren contra Firestore de verdad. */
export async function almacenDePrueba(): Promise<Almacen> {
  if (!process.env.FIRESTORE_EMULATOR_HOST) return new AlmacenMemoria();
  const { initializeApp, getApps } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const { AlmacenFirestore } = await import("@/lib/almacen/firestore");
  const app = getApps()[0] ?? initializeApp({ projectId: "demo-pruebas" });
  return new AlmacenFirestore(getFirestore(app), `prueba-${randomUUID()}`);
}

export function producto(id: string, datos: Partial<Producto> = {}): Producto {
  return {
    id,
    nombre: id,
    slug: id,
    marca: "Marca",
    categoria: "alimento",
    especie: "perro",
    etapa: null,
    contenidoKg: 15,
    precio: 63000,
    precioModo: "mostrar",
    precioLeido: null,
    precioRevisado: true,
    precioActualizadoEl: null,
    notaInterna: null,
    stock: 5,
    stockMinimo: null,
    disponibilidad: "consultar",
    imagen: null,
    publicado: true,
    ...datos,
  };
}
export async function sembrar(a: Almacen, productos: Producto[], sitio: Partial<Sitio> = {}) {
  await a.guardar("configuracion", "sitio", { ...SITIO_INICIAL, ...sitio });
  for (const p of productos) {
    await a.guardar("productos", p.id, p);
    await a.guardar("costos", p.id, {
      productoId: p.id,
      costoBulto: 50000,
      unidadesPorBulto: 1,
      costoUnidad: 50000,
      precioKilo: 5000,
      proveedor: null,
      nota: null,
      actualizadoEl: AHORA.toISOString(),
    });
  }
}
export function ctx(almacen: Almacen, actor: Actor, ahora = AHORA): Ctx {
  return { almacen, actor, ahora };
}
export function entrada(cambios: Partial<PedidoWeb> & Record<string, unknown> = {}) {
  return pedidoWeb.parse({
    clave: randomUUID(),
    items: [{ productoId: "bolsa", cantidad: 1 }],
    nombre: "Ana",
    telefono: "11 5555 5555",
    entrega: { tipo: "envio", barrio: "San Justo", direccion: "Calle 123" },
    medio: "transferencia",
    ...cambios,
  });
}
export function pedir(a: Almacen, actor = ANA, cambios: Parameters<typeof entrada>[0] = {}, ahora = AHORA) {
  return crearPedidoWeb({ ...ctx(a, actor, ahora), email: `${actor.uid}@example.com` }, entrada(cambios));
}
export const ARCHIVO = { proveedor: "local" as const, ruta: "x.jpg", tipo: "image/jpeg", bytes: 10 };
