import { z } from "zod";
import { telefonoValido } from "@/lib/dominio/whatsapp";

export const id = z.string().regex(/^[\w-]{1,80}$/);
export const texto = (max: number) => z.string().trim().max(max, `Hasta ${max} caracteres`);
export const requerido = (max: number, mensaje: string) => z.string().trim().min(1, mensaje).max(max);
export const telefono = z
  .string()
  .trim()
  .max(30)
  .refine(telefonoValido, "Escribí el número con código de área, por ejemplo 11 5555 5555");
export const monto = z.number().int().min(0).max(100_000_000);
export const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida")
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(f);
  }, "Fecha inválida");
export const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida");
export const especie = z.enum(["perro", "gato"]);

/** A propósito no hay precio, envío ni estado: lo que mande el navegador se descarta. */
export const lineaCarrito = z.object({
  productoId: id,
  cantidad: z.number().int().min(1, "Elegí al menos uno").max(50, "Para más de 50, escribinos por WhatsApp"),
  porKilo: z.boolean().default(false),
});
export const lineasCarrito = z.array(lineaCarrito).min(1, "El carrito está vacío").max(40);

export const pedidoWeb = z
  .object({
    clave: z.uuid(),
    items: lineasCarrito,
    nombre: requerido(80, "Decinos tu nombre"),
    telefono,
    entrega: z.object({
      tipo: z.enum(["envio", "retiro_local", "retiro_feria"]),
      barrio: texto(60).default(""),
      direccion: texto(140).default(""),
      referencia: texto(200).default(""),
      franja: texto(60).default(""),
    }),
    medio: z.enum(["transferencia", "efectivo"]),
    aceptaAvisos: z.boolean().default(false),
  })
  .superRefine((p, ctx) => {
    if (p.entrega.tipo !== "envio") return;
    if (p.entrega.barrio.length < 2)
      ctx.addIssue({ code: "custom", path: ["entrega", "barrio"], message: "Elegí tu barrio" });
    if (p.entrega.direccion.length < 4)
      ctx.addIssue({ code: "custom", path: ["entrega", "direccion"], message: "Escribí calle y número" });
  });
export type PedidoWeb = z.input<typeof pedidoWeb>;
