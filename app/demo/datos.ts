import { AlmacenMemoria } from "@/lib/almacen/memoria";
import { fechasDeConsumo } from "@/lib/dominio/calculos";
import { aSlug, diaDeSemana, fechaLocal, sumarDias } from "@/lib/dominio/formato";
import { FRACCIONADO_INICIAL, SITIO_INICIAL } from "@/lib/dominio/inicial";
import type { Categoria, Cliente, Especie, EstadoPedido, Pedido, Producto } from "@/lib/dominio/tipos";

/** Todo inventado: marcas, precios, costos, personas y teléfonos. Nada sale de los datos del negocio. */
const CATALOGO: [nombre: string, marca: string, cat: Categoria, especie: Especie | null, kilos: number, costo: number, precio: number, stock: number, minimo: number][] = [
  ["Trote Adulto", "Trote", "alimento", "perro", 20, 41000, 52000, 9, 3],
  ["Trote Cachorro", "Trote", "alimento", "perro", 15, 38000, 49000, 4, 3],
  ["Monte Claro Adulto", "Monte Claro", "alimento", "perro", 15, 52000, 66000, 2, 3],
  ["Monte Claro Raza Pequeña", "Monte Claro", "alimento", "perro", 7.5, 30000, 39500, 6, 2],
  ["Bigote Adulto", "Bigote", "alimento", "gato", 10, 36000, 47000, 5, 2],
  ["Bigote Gatito", "Bigote", "alimento", "gato", 7.5, 31000, 40000, 0, 2],
  ["Siesta Castrado", "Siesta", "alimento", "gato", 7.5, 44000, 48000, 3, 2],
  ["Arenisca Fina", "Arenisca", "piedras", "gato", 4, 3200, 4800, 22, 8],
];
const NOMBRES = ["Lucía", "Martín", "Carla", "Diego", "Paula", "Nicolás", "Sofía", "Hernán", "Valeria", "Julián", "Rocío", "Tomás"];
const MASCOTAS = ["Milo", "Luna", "Toto", "Frida", "Simón", "Nina"];
const BARRIOS = ["Lomas del Mirador", "San Justo", "La Tablada", "Tapiales", "Ramos Mejía"];

/** Siempre la misma serie: las capturas del portfolio no cambian de un día para el otro. */
function azar(semilla: number) {
  let s = semilla;
  return (n: number) => {
    s = (s * 48271) % 2147483647;
    return s % n;
  };
}
export async function sembrarDemo(ahora: Date): Promise<AlmacenMemoria> {
  const a = new AlmacenMemoria();
  const hoy = fechaLocal(ahora);
  const al = (dia: string, h = 15) => new Date(Math.min(Date.parse(`${dia}T${String(h).padStart(2, "0")}:00:00Z`), ahora.getTime())).toISOString();
  const tirar = azar(20261230);

  await a.guardar("configuracion", "sitio", {
    ...SITIO_INICIAL, whatsapp: "5491155550000", instagram: "ejemplo", direccion: "Av. Ejemplo 1234", razonSocial: "Comercio de ejemplo", cuit: "00-00000000-0", correo: "hola@example.com", iva: 21,
    diasReparto: "Martes, jueves y sábados.", gananciaMinima: 15,
    mediosPago: { transferencia: { alias: "alias.de.ejemplo", titular: "Comercio de ejemplo", plazoHoras: 24 }, efectivo: true },
  });
  await a.guardar("configuracion", "fraccionado", FRACCIONADO_INICIAL);

  const productos: Producto[] = [];
  for (const [nombre, marca, categoria, especie, contenidoKg, costo, precio, stock, stockMinimo] of CATALOGO) {
    const id = aSlug(`${nombre} ${contenidoKg}`);
    const p: Producto = { id, nombre, slug: id, marca, categoria, especie, etapa: null, contenidoKg, precio, precioModo: "mostrar", precioLeido: null, precioRevisado: nombre !== "Siesta Castrado", precioActualizadoEl: al(sumarDias(hoy, -12)), notaInterna: null, stock, stockMinimo, disponibilidad: "consultar", imagen: null, publicado: true };
    productos.push(p);
    await a.guardar("productos", id, p);
    await a.guardar("costos", id, { productoId: id, costoBulto: costo, unidadesPorBulto: 1, costoUnidad: costo, precioKilo: null, proveedor: "Distribuidora de ejemplo", nota: null, actualizadoEl: al(sumarDias(hoy, -12)) });
  }

  const clientes: Cliente[] = NOMBRES.map((nombre, i) => ({
    id: `cliente-${i + 1}`, uid: null, nombre, email: null, telefono: `54911555500${String(i + 10)}`,
    direcciones: [{ barrio: BARRIOS[i % BARRIOS.length], direccion: `Calle de ejemplo ${120 + i * 37}`, referencia: i % 4 === 0 ? "Portón verde" : "" }],
    mascotas: [{ nombre: MASCOTAS[i % MASCOTAS.length], especie: i % 3 === 0 ? "gato" : "perro" }],
    aceptaAvisos: i % 4 !== 3, aceptoAvisosEl: null, tokenBaja: `demo-${i}`, consumos: [], notas: "", creadoEl: al(sumarDias(hoy, -150)),
  }));

  let numero = 0;
  async function pedido(c: Cliente, dia: string, estado: EstadoPedido, extra: Partial<Pedido> = {}) {
    numero += 1;
    const elegidos = [productos[tirar(7)], ...(tirar(3) === 0 ? [productos[7]] : [])];
    const items = elegidos.map((p) => ({ productoId: p.id, nombre: p.nombre, contenidoKg: p.contenidoKg, precio: p.precio, cantidad: p.categoria === "piedras" ? 2 : 1, porKilo: false }));
    const total = items.reduce((s, i) => s + (i.precio ?? 0) * i.cantidad, 0);
    const aprobado = ["pagado", "preparando", "en_reparto", "entregado"].includes(estado);
    const id = `demo-${numero}`;
    const d = c.direcciones[0];
    const p: Pedido = {
      id, numero: `PSF-${String(numero).padStart(4, "0")}`, token: id, estado, canal: (["web", "web", "whatsapp", "feria"] as const)[tirar(4)], clienteId: c.id,
      contacto: { nombre: c.nombre, telefono: c.telefono, email: null },
      entrega: { tipo: "envio", ...d, franja: "A la tarde", fecha: ["pagado", "preparando", "en_reparto"].includes(estado) ? hoy : null, orden: numero },
      items, subtotal: total, envio: 0, total, motivosRevision: estado === "a_confirmar" ? ["disponibilidad"] : [],
      venceEl: estado === "esperando_pago" ? new Date(ahora.getTime() + 20 * 3_600_000).toISOString() : null,
      pago: { medio: "transferencia", estado: aprobado ? "aprobado" : estado === "comprobante_enviado" ? "en_revision" : "pendiente", monto: aprobado ? total : null, aprobadoPor: aprobado ? "Demostración" : null, aprobadoEl: aprobado ? al(dia) : null, motivoRechazo: null, cobradoEnEntrega: null },
      stock: { estado: "libre", cantidades: {} },
      historial: [{ estado, fecha: al(dia), por: c.nombre, nota: null }], creadoEl: al(dia), entregadoEl: estado === "entregado" ? al(dia, 20) : null, ...extra,
    };
    await a.guardar("pedidos", id, p);
    await a.guardar("pedidosCostos", id, { id, items: items.map((i) => ({ productoId: i.productoId, costoUnidad: CATALOGO[productos.findIndex((x) => x.id === i.productoId)][5] })) });
    return p;
  }
  // Veintiséis semanas que crecen de a poco.
  for (let semana = 26; semana >= 0; semana -= 1)
    for (let n = 0; n < 2 + Math.floor((26 - semana) / 4) + tirar(3); n += 1) {
      const dia = sumarDias(hoy, -(semana * 7 + 1 + tirar(6)));
      await pedido(clientes[Math.min(clientes.length - 1, tirar(4 + Math.floor((26 - semana) / 3)))], dia, "entregado");
    }
  // Gente que compró una sola vez: si volviera todo el mundo, el número no diría nada.
  for (const [i, nombre] of ["Marcos", "Elena", "Bruno", "Alicia", "Damián"].entries()) {
    const c: Cliente = { ...clientes[i], id: `unico-${i}`, nombre, telefono: `54911555501${i + 10}`, tokenBaja: `unico-${i}`, mascotas: [], aceptaAvisos: false };
    await a.guardar("clientes", c.id, c);
    await pedido(c, sumarDias(hoy, -(65 + i * 11)), "entregado");
  }
  await pedido(clientes[0], hoy, "a_confirmar");
  await pedido(clientes[5], hoy, "esperando_pago");
  for (const c of [clientes[2], clientes[7]]) {
    const p = await pedido(c, hoy, "comprobante_enviado");
    await a.guardar("comprobantes", `comp-${p.id}`, { id: `comp-${p.id}`, pedidoId: p.id, numero: p.numero, clienteId: c.id, archivo: { proveedor: "local", ruta: "demo", tipo: "image/svg+xml", bytes: 1 }, huella: p.id, subidoEl: al(hoy) });
  }
  await pedido(clientes[1], sumarDias(hoy, -1), "pagado");
  await pedido(clientes[3], sumarDias(hoy, -1), "preparando");
  await pedido(clientes[8], sumarDias(hoy, -1), "en_reparto");
  await a.guardar("contadores", "pedidos", { ultimo: numero });

  for (const [i, c] of clientes.entries()) {
    const p = productos[i % 7];
    const gramos = 200 + (i % 4) * 75;
    const dias = Math.round((p.contenidoKg * 1000) / gramos);
    const ultimaCompra = sumarDias(hoy, -Math.max(1, dias - 2 - i * 3));
    await a.guardar("clientes", c.id, { ...c, consumos: [{ productoId: p.id, descripcion: p.nombre, contenidoKg: p.contenidoKg, gramosPorDia: gramos, ultimaCompra, terminaEl: fechasDeConsumo(ultimaCompra, p.contenidoKg, gramos).terminaEl, avisadoEl: null }] });
  }
  const sabado = sumarDias(hoy, (6 - diaDeSemana(hoy) + 7) % 7);
  await a.guardar("ferias", "plaza", { id: "plaza", lugar: "Plaza de ejemplo", direccion: "Calle de ejemplo y Otra", fecha: sabado, desde: "14:00", hasta: "17:00", nota: null, repite: "semanal", suspendidas: [] });
  await a.guardar("ferias", "domingo", { id: "domingo", lugar: "Feria del parque", direccion: "Av. Ejemplo 500", fecha: sumarDias(sabado, 8), desde: "10:00", hasta: "15:00", nota: null, repite: null, suspendidas: [] });
  await a.guardar("encargos", "e1", { id: "e1", marca: "Colita", tipo: "perro adulto", contenidoKg: 15, contacto: { nombre: "Rocío", telefono: "5491155550020" }, estado: "pendiente", creadoEl: al(sumarDias(hoy, -1)) });
  await a.guardar("encargos", "e2", { id: "e2", marca: "Maullín", tipo: "gato castrado", contenidoKg: 7.5, contacto: { nombre: "Tomás", telefono: "5491155550021" }, estado: "llego", creadoEl: al(sumarDias(hoy, -6)) });
  await a.guardar("compras", "c1", { id: "c1", proveedor: "Distribuidora de ejemplo", items: [{ productoId: productos[5].id, encargoId: null, descripcion: "Bigote Gatito 7,5 kg", cantidad: 6 }], estado: "pedida", creadaEl: al(sumarDias(hoy, -2)), recibidaEl: null });
  return a;
}
