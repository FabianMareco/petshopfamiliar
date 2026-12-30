import { beforeEach, describe, expect, it } from "vitest";
import type { Almacen } from "@/lib/almacen/tipos";
import type { Pedido } from "@/lib/dominio/tipos";
import { armarFerias } from "@/lib/servicios/publico";
import { darDeBaja, esquemaAviso, pedirAviso } from "@/lib/servicios/clientes";
import * as g from "@/lib/servicios/gestion";
import { entregadosEnSemana, resumir, vuelvenEn60 } from "@/lib/servicios/numeros";
import { adjuntarComprobante, rechazarPago } from "@/lib/servicios/pedidos";
import { AHORA, almacenDePrueba, ANA, ARCHIVO, ctx, DUENO, pedir, producto, sembrar } from "../apoyo";

let a: Almacen;
beforeEach(async () => {
  a = await almacenDePrueba();
  await sembrar(a, [producto("bolsa", { stock: 2, stockMinimo: 3 }), producto("otra", { stock: 9, stockMinimo: 3 })]);
});
const aviso = { nombre: "Ana", telefono: "11 5555 5555", productoId: "bolsa", descripcion: "bolsa", contenidoKg: 15, gramosPorDia: 350, fechaCompra: "2026-11-23", acepta: true };

describe("para avisar hoy", () => {
  it("15 kg a 350 g dura 42 días y avisa en el 37", async () => {
    await pedirAviso(ctx(a, ANA), esquemaAviso.parse(aviso));
    const clientes = await a.listar("clientes");
    expect(clientes[0].consumos[0].terminaEl).toBe("2027-01-04");
    expect(g.paraAvisar(clientes, "2026-12-29")).toHaveLength(0);
    expect(g.paraAvisar(clientes, "2026-12-30")).toMatchObject([{ diasQueQuedan: 5 }]);
  });
  it("sin consentimiento no se guarda, y la baja lo saca de la lista", async () => {
    expect(esquemaAviso.safeParse({ ...aviso, acepta: false }).success).toBe(false);
    await pedirAviso(ctx(a, ANA), esquemaAviso.parse(aviso));
    const [c] = await a.listar("clientes");
    expect(await darDeBaja(ctx(a, ANA), c.tokenBaja)).toBe(true);
    expect(g.paraAvisar(await a.listar("clientes"), "2026-12-30")).toHaveLength(0);
  });
  it("después de avisar no se repite", async () => {
    await pedirAviso(ctx(a, ANA), esquemaAviso.parse(aviso));
    const [c] = await a.listar("clientes");
    await g.cambiarConsumo(ctx(a, DUENO), { clienteId: c.id, descripcion: "bolsa", hacer: "avisado" });
    expect(g.paraAvisar(await a.listar("clientes"), "2026-12-30")).toHaveLength(0);
  });
});
describe("compras", () => {
  it("junta bajo mínimo y encargos; al recibir suma stock una sola vez", async () => {
    expect(g.bajoMinimo(await a.listar("productos"), [], AHORA).map((b) => [b.producto.id, b.sugerido])).toEqual([["bolsa", 4]]);
    await a.guardar("encargos", "e1", { id: "e1", marca: "X", tipo: "perro", contenidoKg: null, contacto: { nombre: "Ana", telefono: "1155555555" }, estado: "pendiente", creadoEl: AHORA.toISOString() });
    await g.crearCompra(ctx(a, DUENO), { proveedor: "", items: [{ productoId: "bolsa", encargoId: null, descripcion: "bolsa", cantidad: 4 }, { productoId: null, encargoId: "e1", descripcion: "X", cantidad: 1 }] });
    expect((await a.leer("encargos", "e1"))?.estado).toBe("pedido");
    const [c] = await a.listar("compras");
    await g.cerrarCompra(ctx(a, DUENO), { id: c.id, recibida: true });
    expect((await a.leer("productos", "bolsa"))?.stock).toBe(6);
    expect((await a.leer("encargos", "e1"))?.estado).toBe("llego");
    await expect(g.cerrarCompra(ctx(a, DUENO), { id: c.id, recibida: true })).rejects.toMatchObject({ codigo: "estado" });
  });
});
it("suspender una fecha la saca de la página y deja las demás", async () => {
  const { id } = await g.guardarFeria(ctx(a, DUENO), g.esquemaFeria.parse({ id: null, lugar: "Plaza", direccion: null, fecha: "2027-01-02", desde: "14:00", hasta: "17:00", nota: null, repite: "semanal" }));
  await g.suspenderFeria(ctx(a, DUENO), { id, fecha: "2027-01-02", suspender: true });
  expect((await armarFerias(a, AHORA)).proxima).toMatchObject({ fecha: "2027-01-09" });
});
it("borra comprobantes viejos de pedidos cerrados, y solo esos", async () => {
  const { id } = await pedir(a);
  await adjuntarComprobante(ctx(a, ANA), { pedidoId: id, archivo: ARCHIVO, huella: "h" });
  const tarde = new Date(AHORA.getTime() + 91 * 86_400_000);
  const borrados: string[] = [];
  const borrar = async (c: { ruta: string }) => void borrados.push(c.ruta);
  expect(await g.limpiarComprobantes(ctx(a, DUENO, tarde), borrar)).toBe(0);
  await a.actualizar("pedidos", id, { estado: "entregado", entregadoEl: AHORA.toISOString() });
  expect(await g.limpiarComprobantes(ctx(a, DUENO, new Date(AHORA.getTime() + 89 * 86_400_000)), borrar)).toBe(0);
  expect(await g.limpiarComprobantes(ctx(a, DUENO, tarde), borrar)).toBe(1);
  expect(borrados).toEqual(["x.jpg"]);
  expect(await a.listar("comprobantes")).toHaveLength(0);
});
it("archiva los vencidos después de una semana", async () => {
  const { id } = await pedir(a);
  await adjuntarComprobante(ctx(a, ANA), { pedidoId: id, archivo: ARCHIVO, huella: "h" });
  await rechazarPago(ctx(a, DUENO), { id, motivo: "No entró" });
  await g.archivarVencidos(ctx(a, DUENO, new Date(AHORA.getTime() + 3 * 86_400_000)));
  expect((await a.leer("pedidos", id))?.estado).toBe("esperando_pago");
  await g.archivarVencidos(ctx(a, DUENO, new Date(AHORA.getTime() + 9 * 86_400_000)));
  expect((await a.leer("pedidos", id))?.estado).toBe("vencido");
});
describe("números", () => {
  const p = (id: string, clienteId: string, dia: string, total = 1000) => ({ id, clienteId, estado: "entregado", total, canal: "web", entregadoEl: `${dia}T15:00:00.000Z`, creadoEl: `${dia}T12:00:00.000Z`, entrega: { tipo: "envio", barrio: "San Justo" }, items: [{ productoId: "x", nombre: "X", contenidoKg: 15, precio: total, cantidad: 1, porKilo: false }] }) as unknown as Pedido;
  it("semanas, ganancia y clientes que vuelven", () => {
    const ps = [p("1", "ana", "2026-10-01"), p("2", "ana", "2026-11-20"), p("3", "beto", "2026-09-01"), p("4", "caro", "2026-12-29"), p("5", "beto", "2026-12-28")];
    expect(entregadosEnSemana(ps, "2026-12-30")).toBe(2);
    expect(vuelvenEn60(ps, "2026-12-30")).toEqual({ vuelven: 1, total: 2 });
    const r = resumir(ps, [{ id: "4", items: [{ productoId: "x", costoUnidad: 700 }] }], "2026-12-30", "semana", 2);
    expect(r.periodos.at(-1)).toMatchObject({ clave: "2026-12-28", ventas: 2000, ganancia: 300, pedidos: 2 });
    expect(r.sinCosto).toBe(1);
  });
});
