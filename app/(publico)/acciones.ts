"use server";
import { crearArrepentimiento, crearEncargo, darDeBaja, esquemaArrepentimiento, esquemaAviso, esquemaEncargo, pedirAviso } from "@/lib/servicios/clientes";
import { ctxVisitante, resolver } from "@/lib/servidor/pedido";
import { z } from "zod";

export async function accionAviso(entrada: unknown) {
  return resolver(esquemaAviso, entrada, async (e) => pedirAviso(await ctxVisitante("aviso", 8, 60), e));
}
export async function accionEncargo(entrada: unknown) {
  return resolver(esquemaEncargo, entrada, async (e) => crearEncargo(await ctxVisitante("encargo", 8, 60), e));
}
export async function accionArrepentimiento(entrada: unknown) {
  return resolver(esquemaArrepentimiento, entrada, async (e) => crearArrepentimiento(await ctxVisitante("arrepentimiento", 5, 60), e));
}
export async function accionBaja(token: unknown) {
  return resolver(z.string().max(64), token, async (t) => darDeBaja(await ctxVisitante("baja", 20, 60), t));
}
