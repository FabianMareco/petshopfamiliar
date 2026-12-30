"use server";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { exigir, type Ctx } from "@/lib/servicios/contexto";
import { id, pedidoWeb, texto } from "@/lib/servicios/esquemas";
import { consumirLimite } from "@/lib/servicios/limites";
import { adjuntarComprobante, cancelarPedido, crearPedidoWeb } from "@/lib/servicios/pedidos";
import { borrarPrivado, guardarPrivado, leerSubida } from "@/lib/servidor/archivos";
import { obtenerAlmacen } from "@/lib/servidor/firebase";
import { huellaIp, resolver } from "@/lib/servidor/pedido";
import { ETIQUETA_CATALOGO } from "@/lib/servidor/publico";
import { sesionCliente } from "@/lib/servidor/sesion";

async function ctxCliente(accion: string, maximo: number): Promise<Ctx & { email: string }> {
  const s = await sesionCliente();
  exigir(s, "Tu sesión venció. Volvé a ingresar con Google.", "sin_sesion");
  const almacen = await obtenerAlmacen();
  const ahora = new Date();
  // Por cuenta y por IP: con una sola de las dos alcanza con cambiar la otra.
  await consumirLimite(almacen, `${accion}_uid_${s.uid}`, maximo, 60, ahora);
  await consumirLimite(almacen, `${accion}_ip_${await huellaIp()}`, maximo * 3, 60, ahora);
  return { almacen, ahora, actor: { uid: s.uid, nombre: "cliente", rol: "cliente" }, email: s.email };
}

export async function accionCrearPedido(entrada: unknown) {
  return resolver(pedidoWeb, entrada, async (e) => {
    const r = await crearPedidoWeb(await ctxCliente("pedido", 10), e);
    updateTag(ETIQUETA_CATALOGO);
    return { id: r.id };
  });
}
export async function accionComprobante(datos: FormData) {
  return resolver(z.object({ pedidoId: id }), { pedidoId: datos.get("pedidoId") }, async ({ pedidoId }) => {
    const ctx = await ctxCliente("comprobante", 15);
    // Se controla el dueño antes de guardar nada: si no, cualquiera podría llenar el espacio.
    const p = await ctx.almacen.leer("pedidos", pedidoId);
    exigir(p && p.clienteId === ctx.actor.uid, "No encontramos ese pedido.", "no_existe");
    const { bytes, tipo, huella } = await leerSubida(datos.get("archivo"), true);
    const archivo = await guardarPrivado(bytes, tipo);
    try {
      await adjuntarComprobante(ctx, { pedidoId, archivo, huella });
    } catch (e) {
      await borrarPrivado(archivo).catch(() => undefined);
      throw e;
    }
    refresh();
  });
}
export async function accionCancelarMio(entrada: unknown) {
  return resolver(z.object({ id, motivo: texto(200).default("") }), entrada, async (e) => {
    await cancelarPedido(await ctxCliente("cancelar", 20), { id: e.id, motivo: e.motivo || "Lo canceló el cliente" });
    updateTag(ETIQUETA_CATALOGO);
    refresh();
  });
}
export async function accionAvisos(acepta: unknown) {
  return resolver(z.boolean(), acepta, async (valor) => {
    const ctx = await ctxCliente("avisos", 20);
    const c = await ctx.almacen.leer("clientes", ctx.actor.uid);
    exigir(c, "Todavía no tenés pedidos.", "no_existe");
    await ctx.almacen.actualizar("clientes", c.id, { aceptaAvisos: valor, aceptoAvisosEl: valor ? ctx.ahora.toISOString() : c.aceptoAvisosEl });
    refresh();
  });
}
