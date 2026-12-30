import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Almacen } from "@/lib/almacen/tipos";
import { estadoEfectivo } from "@/lib/dominio/estados";
import { consumirLimite } from "@/lib/servicios/limites";
import {
  adjuntarComprobante, aprobarPago, avanzarPedido, cancelarPedido, confirmarPedido, crearPedidoManual, entregarPedido, marcarReintegro, noEntregado, programarEntrega, rechazarPago,
} from "@/lib/servicios/pedidos";
import { AHORA, ANA, ARCHIVO, BETO, DUENO, REPARTO, almacenDePrueba, ctx, entrada, pedir, producto, sembrar } from "../apoyo";

let a: Almacen;
const leer = async (id: string) => (await a.leer("pedidos", id))!;
const stock = async (id = "bolsa") => (await a.leer("productos", id))!.stock;
const horas = (h: number) => new Date(AHORA.getTime() + h * 3_600_000);
const subir = (pedidoId: string, actor = ANA, ahora = AHORA) =>
  adjuntarComprobante(ctx(a, actor, ahora), { pedidoId, archivo: ARCHIVO, huella: "abc" });
const codigo = (c: string) => expect.objectContaining({ codigo: c });

beforeEach(async () => {
  a = await almacenDePrueba();
  await sembrar(a, [producto("bolsa"), producto("otra", { precio: 7000, stock: null }), producto("sin-precio", { precio: null, precioModo: "consultar" })]);
});

describe("el servidor decide", () => {
  it("ignora precio, envío, total y estado manipulados", async () => {
    const { id } = await pedir(a, ANA, {
      items: [{ productoId: "bolsa", cantidad: 2, precio: 1 } as never],
      total: 1, envio: -5000, estado: "pagado",
    });
    const p = await leer(id);
    expect(p).toMatchObject({ estado: "esperando_pago", subtotal: 126000, envio: 0, total: 126000, numero: "PSF-0001" });
    expect(p.items[0].precio).toBe(63000);
  });
  it.each([0, -1, 1.5, 51])("rechaza la cantidad %s", (cantidad) => {
    expect(() => entrada({ items: [{ productoId: "bolsa", cantidad }] })).toThrow();
  });
  it("un doble envío no crea dos pedidos, ni siquiera a la vez", async () => {
    const clave = randomUUID();
    const r = await Promise.all([pedir(a, ANA, { clave }), pedir(a, ANA, { clave })]);
    expect(r[0].id).toBe(r[1].id);
    expect(await a.listar("pedidos")).toHaveLength(1);
  });
  it("la clave de otra cuenta no devuelve un pedido ajeno", async () => {
    const clave = randomUUID();
    const [x, y] = [await pedir(a, ANA, { clave }), await pedir(a, BETO, { clave })];
    expect(x.id).not.toBe(y.id);
  });
  it("numera de corrido con pedidos simultáneos", async () => {
    await Promise.all([1, 2, 3].map(() => pedir(a)));
    expect((await a.listar("pedidos")).map((p) => p.numero).sort()).toEqual(["PSF-0001", "PSF-0002", "PSF-0003"]);
  });
  it("respeta el mínimo de compra", async () => {
    await sembrar(a, [producto("bolsa")], { minimoCompra: 100000 });
    await expect(pedir(a)).rejects.toEqual(codigo("minimo"));
  });
  it("retiro, efectivo y kilo apagados se rechazan", async () => {
    await expect(pedir(a, ANA, { entrega: { tipo: "retiro_local" } })).rejects.toEqual(codigo("retiro"));
    await expect(pedir(a, ANA, { medio: "efectivo" })).rejects.toEqual(codigo("medio"));
    await expect(pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 1, porKilo: true }] })).rejects.toEqual(codigo("kilo_apagado"));
  });
  it("no se vende lo que no está publicado", async () => {
    await a.actualizar("productos", "bolsa", { publicado: false });
    await expect(pedir(a)).rejects.toEqual(codigo("producto"));
  });
});

describe("qué necesita revisión", () => {
  it("fuera de zona no suma un envío inventado ni pide transferir", async () => {
    const { id } = await pedir(a, ANA, { entrega: { tipo: "envio", barrio: "Morón", direccion: "Calle 1" } });
    expect(await leer(id)).toMatchObject({ estado: "a_confirmar", envio: null, total: null, motivosRevision: ["envio"], venceEl: null });
  });
  it("stock insuficiente se puede encargar, sin sobrevender", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 6 }] });
    expect(await leer(id)).toMatchObject({ estado: "a_confirmar", motivosRevision: ["disponibilidad"], stock: { estado: "libre" } });
  });
  it("dos renglones del mismo producto suman para el stock", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 3 }, { productoId: "bolsa", cantidad: 3 }] });
    const p = await leer(id);
    expect(p.items).toHaveLength(1);
    expect(p.motivosRevision).toContain("disponibilidad");
  });
  it("precio sin revisar o sin definir", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "sin-precio", cantidad: 1 }] });
    expect(await leer(id)).toMatchObject({ estado: "a_confirmar", total: null, motivosRevision: ["precio"] });
    await expect(confirmarPedido(ctx(a, DUENO), { id, envio: null, precios: [null], seguirSinStock: false })).rejects.toEqual(codigo("precio"));
    const p = await confirmarPedido(ctx(a, DUENO), { id, envio: null, precios: [40000], seguirSinStock: false });
    expect(p).toMatchObject({ estado: "esperando_pago", total: 40000 });
  });
});

describe("stock y vencimiento", () => {
  it("cinco bolsas y seis pedidos a la vez: uno queda para confirmar", async () => {
    await Promise.all([1, 2, 3, 4, 5, 6].map(() => pedir(a)));
    const estados = (await a.listar("pedidos")).map((p) => p.estado);
    expect(estados.filter((e) => e === "esperando_pago")).toHaveLength(5);
    expect(estados.filter((e) => e === "a_confirmar")).toHaveLength(1);
    expect(await stock()).toBe(5);
  });
  it("un pedido vencido libera la reserva sin que nadie entre al panel", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 5 }] });
    expect((await leer((await pedir(a, BETO)).id)).estado).toBe("a_confirmar");
    expect(estadoEfectivo(await leer(id), horas(24))).toBe("vencido");
    const b = await pedir(a, BETO, { items: [{ productoId: "bolsa", cantidad: 5 }] }, horas(25));
    expect((await leer(b.id)).estado).toBe("esperando_pago");
    await expect(subir(id, ANA, horas(25))).rejects.toEqual(codigo("vencido"));
  });
  it("con comprobante subido, la reserva ya no vence", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 5 }] });
    await subir(id);
    expect((await leer((await pedir(a, BETO, {}, horas(48))).id)).estado).toBe("a_confirmar");
  });
  it("descuenta al aprobar y devuelve al cancelar, con reintegro pendiente", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 2 }] });
    await subir(id);
    expect(await stock()).toBe(5);
    await aprobarPago(ctx(a, DUENO), { id, sinComprobante: false });
    expect(await stock()).toBe(3);
    expect(await a.leer("reservas", "bolsa")).toMatchObject({ porPedido: {} });
    const p = await cancelarPedido(ctx(a, DUENO), { id, motivo: "" });
    expect(p.pago.estado).toBe("reintegro_pendiente");
    expect(await stock()).toBe(5);
    expect((await marcarReintegro(ctx(a, DUENO), { id })).pago.estado).toBe("reintegrado");
  });
  it("confirmar sin stock pide una decisión expresa y no descuenta de más", async () => {
    const { id } = await pedir(a, ANA, { items: [{ productoId: "bolsa", cantidad: 7 }] });
    const c = { id, envio: null, precios: [], seguirSinStock: false };
    await expect(confirmarPedido(ctx(a, DUENO), c)).rejects.toEqual(codigo("sin_stock"));
    await confirmarPedido(ctx(a, DUENO), { ...c, seguirSinStock: true });
    await subir(id);
    await aprobarPago(ctx(a, DUENO), { id, sinComprobante: false });
    expect(await stock()).toBe(0);
  });
  it("un aumento posterior no toca el pedido", async () => {
    const { id } = await pedir(a);
    await a.actualizar("productos", "bolsa", { precio: 99000 });
    await a.actualizar("costos", "bolsa", { costoUnidad: 90000 });
    expect((await leer(id)).total).toBe(63000);
    expect((await a.leer("pedidosCostos", id))!.items[0].costoUnidad).toBe(50000);
  });
});

describe("quién puede qué", () => {
  it("un cliente no toca el pedido de otro", async () => {
    const { id } = await pedir(a);
    await expect(subir(id, BETO)).rejects.toEqual(codigo("no_existe"));
    await expect(cancelarPedido(ctx(a, BETO), { id, motivo: "" })).rejects.toEqual(codigo("no_existe"));
  });
  it("solo un dueno aprueba, y solo con comprobante", async () => {
    const { id } = await pedir(a);
    await expect(aprobarPago(ctx(a, DUENO), { id, sinComprobante: true })).rejects.toEqual(codigo("estado"));
    await subir(id);
    for (const actor of [ANA, REPARTO]) await expect(aprobarPago(ctx(a, actor), { id, sinComprobante: false })).rejects.toEqual(codigo("sin_permiso"));
    expect(await aprobarPago(ctx(a, DUENO), { id, sinComprobante: false })).toMatchObject({ estado: "pagado", pago: { aprobadoPor: "Administración", monto: 63000 } });
  });
  it("rechazar vuelve a esperar el pago, con motivo y plazo nuevo", async () => {
    const { id } = await pedir(a);
    await subir(id);
    const p = await rechazarPago({ ...ctx(a, DUENO, horas(30)) }, { id, motivo: "El monto no coincide" });
    expect(p).toMatchObject({ estado: "esperando_pago", pago: { motivoRechazo: "El monto no coincide" } });
    expect(p.venceEl).toBe(horas(54).toISOString());
  });
  it("reparto solo mueve lo que tiene para hoy", async () => {
    const { id } = await pedir(a);
    await subir(id);
    await aprobarPago(ctx(a, DUENO), { id, sinComprobante: false });
    await avanzarPedido(ctx(a, DUENO), { id, a: "preparando" });
    await expect(avanzarPedido(ctx(a, REPARTO), { id, a: "en_reparto" })).rejects.toEqual(codigo("sin_permiso"));
    await programarEntrega(ctx(a, DUENO), { id, fecha: "2026-12-30", orden: 1 });
    await avanzarPedido(ctx(a, REPARTO), { id, a: "en_reparto" });
    await noEntregado(ctx(a, REPARTO), { id, motivo: "No había nadie" });
    await avanzarPedido(ctx(a, REPARTO), { id, a: "en_reparto" });
    expect((await entregarPedido(ctx(a, REPARTO), { id, cobro: null })).estado).toBe("entregado");
    await expect(cancelarPedido(ctx(a, DUENO), { id, motivo: "" })).rejects.toEqual(codigo("estado"));
  });
  it("no se puede preparar sin pago", async () => {
    const { id } = await pedir(a);
    await expect(avanzarPedido(ctx(a, DUENO), { id, a: "preparando" })).rejects.toEqual(codigo("estado"));
  });
});

describe("carga manual", () => {
  const manual = (c = {}) => ({
    clave: randomUUID(), canal: "feria" as const, clienteId: null, nombre: "Carla", telefono: "11 4444 4444",
    items: [{ productoId: "bolsa", cantidad: 1, porKilo: false, precio: null }],
    entrega: { tipo: "envio" as const, barrio: "Tapiales", direccion: "", referencia: "", fecha: null },
    envio: 0, medio: "efectivo" as const, entregadoYa: false, ...c,
  });
  it("en efectivo va directo a preparar y se cobra al entregar", async () => {
    const { id } = await crearPedidoManual(ctx(a, DUENO), manual());
    expect((await leer(id)).estado).toBe("preparando");
    expect(await stock()).toBe(4);
    await expect(entregarPedido(ctx(a, DUENO), { id, cobro: null })).rejects.toEqual(codigo("cobro"));
    expect(await entregarPedido(ctx(a, DUENO), { id, cobro: { medio: "transferencia", monto: 63000 } })).toMatchObject({ estado: "entregado", pago: { cobradoEnEntrega: { medio: "transferencia" } } });
  });
  it("venta en la feria: entregada y cobrada en un paso", async () => {
    const { id } = await crearPedidoManual(ctx(a, DUENO), manual({ entregadoYa: true }));
    expect(await leer(id)).toMatchObject({ estado: "entregado", total: 63000, pago: { estado: "aprobado" } });
  });
  it("reconoce al cliente por el teléfono", async () => {
    await crearPedidoManual(ctx(a, DUENO), manual());
    await crearPedidoManual(ctx(a, DUENO), manual({ telefono: "+54 9 11 4444-4444" }));
    expect(await a.listar("clientes")).toHaveLength(1);
  });
  it("reparto y clientes no cargan pedidos a mano", async () => {
    for (const x of [REPARTO, ANA]) await expect(crearPedidoManual(ctx(a, x), manual())).rejects.toEqual(codigo("sin_permiso"));
  });
});

it("limita los intentos y se libera al pasar la ventana", async () => {
  for (let i = 0; i < 3; i++) await consumirLimite(a, "k", 3, 10, AHORA);
  await expect(consumirLimite(a, "k", 3, 10, AHORA)).rejects.toEqual(codigo("limite"));
  await consumirLimite(a, "k", 3, 10, horas(1));
});
