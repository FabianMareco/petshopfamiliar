import { beforeEach, describe, expect, it } from "vitest";
import type { Almacen } from "@/lib/almacen/tipos";
import { ACCIONES, buscarAccion, type CtxPanel, type NombreAccion, type PuertoUsuarios } from "@/lib/panel/acciones";
import { cargarVista, resolverRuta, VISTAS, type DatosDe, type NombreVista } from "@/lib/panel/vistas";
import type { Actor } from "@/lib/servicios/contexto";
import { armarCatalogo } from "@/lib/servicios/publico";
import * as pro from "@/lib/servicios/productos";
import { adjuntarComprobante, aprobarPago, avanzarPedido, programarEntrega } from "@/lib/servicios/pedidos";
import { actorDesdeToken, clienteDesdeToken } from "@/lib/servidor/sesion";
import { AHORA, almacenDePrueba, ANA, ARCHIVO, ctx, DUENO, pedir, producto, REPARTO, sembrar } from "../apoyo";

const usuarios: PuertoUsuarios = { listar: async () => [{ uid: "dueno-1", nombre: "A", correo: "a@example.com", rol: "dueno" }], invitar: async () => ({ enlace: "x" }), quitar: async () => undefined };
const cp = (a: Almacen, actor: Actor): CtxPanel => ({ ...ctx(a, actor), usuarios });
let a: Almacen;
beforeEach(async () => {
  a = await almacenDePrueba();
  await sembrar(a, [producto("bolsa", { stock: 5 }), producto("chica", { contenidoKg: 8, precio: 20300 }), producto("otra", { marca: "Otra", precio: 10000 })]);
});
async function enReparto() {
  const { id } = await pedir(a);
  await adjuntarComprobante(ctx(a, ANA), { pedidoId: id, archivo: ARCHIVO, huella: "h" });
  await aprobarPago(ctx(a, DUENO), { id, sinComprobante: false });
  await avanzarPedido(ctx(a, DUENO), { id, a: "preparando" });
  await programarEntrega(ctx(a, DUENO), { id, fecha: "2026-12-30", orden: 0 });
  return id;
}

describe("rol reparto", () => {
  it("ve solo el reparto, y sin nada de costos", async () => {
    const id = await enReparto();
    for (const v of Object.keys(VISTAS) as NombreVista[]) {
      if (v === "reparto") continue;
      await expect(cargarVista(cp(a, REPARTO), v, { id }), v).rejects.toMatchObject({ codigo: "sin_permiso" });
    }
    const datos = (await cargarVista(cp(a, REPARTO), "reparto", { dia: "2027-01-15" })) as DatosDe<"reparto">;
    expect(datos.fecha).toBe("2026-12-30");
    expect(datos.entregas).toHaveLength(1);
    expect(datos.sinDia).toEqual([]);
    const texto = JSON.stringify(datos).toLowerCase();
    for (const palabra of ["costo", "ganancia", "gana", "margen", "50000", "example.com", "aprobadopor"]) expect(texto, palabra).not.toContain(palabra);
  });
  it("solo puede hacer tres acciones, y ninguna devuelve el pedido", async () => {
    const puede = (Object.keys(ACCIONES) as NombreAccion[]).filter((n) => {
      try {
        buscarAccion(n, "reparto");
        return true;
      } catch {
        return false;
      }
    });
    expect(puede.sort()).toEqual(["avanzarPedido", "entregarPedido", "noEntregado"]);
    const id = await enReparto();
    expect(await ACCIONES.avanzarPedido.hacer(cp(a, REPARTO), { id, a: "en_reparto" })).toBeUndefined();
    expect(await ACCIONES.entregarPedido.hacer(cp(a, REPARTO), { id, cobro: null })).toBeUndefined();
  });
  it("no toca pedidos de otro día ni manda a preparar", async () => {
    const id = await enReparto();
    await programarEntrega(ctx(a, DUENO), { id, fecha: "2026-12-31", orden: 0 });
    await expect(avanzarPedido(ctx(a, REPARTO), { id, a: "en_reparto" })).rejects.toMatchObject({ codigo: "sin_permiso" });
  });
  it("un cliente no puede usar ninguna acción", () => {
    for (const n of Object.keys(ACCIONES)) expect(() => buscarAccion(n, "cliente"), n).toThrow();
    for (const n of ["constructor", "__proto__", "toString", 3, null]) expect(() => buscarAccion(n, "dueno")).toThrow();
  });
});

describe("venta por kilo", () => {
  const bien = { declara: true as const, numero: "EX-2026-123", fecha: "2026-10-01" };
  it("se rechaza sin declaración, número o fecha, aunque se llame a mano", async () => {
    for (const mal of [{ ...bien, declara: false }, { ...bien, numero: "" }, { ...bien, numero: "  " }, { ...bien, fecha: "" }, { ...bien, fecha: "2027-05-01" }, {}])
      await expect(pro.encenderKilo(ctx(a, DUENO), mal as never)).rejects.toThrow();
    expect(await a.leer("configuracion", "fraccionado")).toBeNull();
  });
  it("Ajustes no puede encenderla por otro camino", () => {
    for (const e of [{ habilitado: true }, { fraccionado: { habilitado: true } }, { id: "fraccionado" }]) expect(ACCIONES.guardarAjustes.esquema.safeParse(e).success).toBe(false);
  });
  it("con permiso aparece en la página y se puede apagar", async () => {
    expect(JSON.stringify(await armarCatalogo(a, AHORA))).not.toContain("5000,");
    await pro.encenderKilo(ctx(a, DUENO), bien);
    expect((await armarCatalogo(a, AHORA)).productos.find((p) => p.id === "bolsa")?.precioKilo).toBe(5000);
    expect(await a.leer("configuracion", "fraccionado")).toMatchObject({ autorizacion: { numero: "EX-2026-123", declaradoPor: expect.stringContaining("dueno-1"), declaradoEl: AHORA.toISOString() } });
    await pro.apagarKilo(ctx(a, DUENO));
    expect((await armarCatalogo(a, AHORA)).productos.find((p) => p.id === "bolsa")?.precioKilo ?? null).toBeNull();
  });
  it("reparto no la enciende", async () => {
    await expect(pro.encenderKilo(ctx(a, REPARTO), bien)).rejects.toMatchObject({ codigo: "sin_permiso" });
  });
});

describe("aumento por marca", () => {
  const e = { marca: "Marca", porcentaje: 8, conCosto: true, vistos: { bolsa: 63000, chica: 20300 } };
  it("redondea, sube el costo, no toca otras marcas y se deshace", async () => {
    const { loteId, cantidad } = await pro.aplicarAumento(ctx(a, DUENO), e);
    expect(cantidad).toBe(2);
    expect((await a.leer("productos", "bolsa"))?.precio).toBe(68000);
    expect((await a.leer("productos", "chica"))?.precio).toBe(22000);
    expect((await a.leer("productos", "otra"))?.precio).toBe(10000);
    expect((await a.leer("costos", "bolsa"))?.costoUnidad).toBe(54000);
    expect(await pro.deshacerAumento(ctx(a, DUENO), loteId)).toEqual({ vueltos: 2, salteados: [] });
    expect((await a.leer("productos", "bolsa"))?.precio).toBe(63000);
    expect((await a.leer("costos", "bolsa"))?.costoUnidad).toBe(50000);
    await expect(pro.deshacerAumento(ctx(a, DUENO), loteId)).rejects.toMatchObject({ codigo: "estado" });
  });
  it("no aplica si un precio cambió desde la vista previa", async () => {
    await pro.confirmarPrecio(ctx(a, DUENO), { id: "bolsa", precio: 64000 });
    await expect(pro.aplicarAumento(ctx(a, DUENO), e)).rejects.toMatchObject({ codigo: "cambio" });
  });
  it("deshacer respeta lo que se corrigió a mano después", async () => {
    const { loteId } = await pro.aplicarAumento(ctx(a, DUENO), e);
    await pro.confirmarPrecio(ctx(a, DUENO), { id: "bolsa", precio: 70000 });
    expect(await pro.deshacerAumento(ctx(a, DUENO), loteId)).toEqual({ vueltos: 1, salteados: ["bolsa"] });
    expect((await a.leer("productos", "bolsa"))?.precio).toBe(70000);
  });
  it("no cambia un pedido ya hecho", async () => {
    const { id } = await pedir(a);
    await pro.aplicarAumento(ctx(a, DUENO), e);
    expect((await a.leer("pedidos", id))?.total).toBe(63000);
  });
});

it("un producto por bulto calcula el costo de cada unidad", async () => {
  const { id } = await pro.guardarProducto(ctx(a, DUENO), pro.esquemaProducto.parse({ id: null, nombre: "Piedras", marca: null, categoria: "piedras", especie: "gato", etapa: null, contenidoKg: 2, precio: 3000, costoBulto: 12000, unidadesPorBulto: 6, precioKilo: null, proveedor: null, stock: 12, stockMinimo: 4, disponibilidad: "consultar", imagen: null, publicado: true, notaInterna: null }));
  expect((await a.leer("costos", id))?.costoUnidad).toBe(2000);
  expect((await a.leer("productos", id))?.slug).toBe("piedras-2-kg");
});
it("Hoy junta lo que espera a la familia", async () => {
  await pedir(a, ANA, { entrega: { tipo: "envio", barrio: "Morón", direccion: "Calle 1" } as never });
  const d = (await cargarVista(cp(a, DUENO), "hoy", {})) as DatosDe<"hoy">;
  expect(d.confirmar).toHaveLength(1);
  expect(d.pendientes.map((p) => p.clave)).toContain("alias");
  expect(d.pendientes.every((p) => resolverRuta(p.ruta.slice(1).split(/[?#]/)[0].split("/").filter(Boolean)))).toBe(true);
});
it("las otras vistas del panel cargan", async () => {
  const { id } = await pedir(a);
  await a.guardar("ferias", "f", { id: "f", lugar: "Plaza", direccion: null, fecha: "2027-01-02", desde: "14:00", hasta: "17:00", nota: null, repite: "semanal", suspendidas: [] });
  for (const v of Object.keys(VISTAS) as NombreVista[]) await expect(cargarVista(cp(a, DUENO), v, v === "pedido" ? { id } : v === "producto" ? { id: "bolsa" } : v === "cliente" ? { id: "ana" } : {}), v).resolves.toBeTruthy();
});
it("la sesión depende de cómo entró: Google nunca abre el panel", () => {
  const t = { uid: "x", email: "a@example.com", email_verified: true, rol: "dueno", firebase: { sign_in_provider: "google.com", identities: {} } };
  expect(actorDesdeToken(t as never)).toBeNull();
  expect(clienteDesdeToken(t as never)).not.toBeNull();
  const clave = { ...t, firebase: { sign_in_provider: "password", identities: {} } };
  expect(actorDesdeToken(clave as never)?.rol).toBe("dueno");
  expect(clienteDesdeToken(clave as never)).toBeNull();
  expect(actorDesdeToken({ ...clave, rol: undefined } as never)).toBeNull();
  expect(clienteDesdeToken({ ...t, email_verified: false } as never)).toBeNull();
});
