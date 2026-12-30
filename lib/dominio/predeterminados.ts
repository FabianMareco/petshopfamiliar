import type { Sitio } from "./tipos";

export const COMERCIO = "petshopfamily";
export const NOMBRE = "Pet Shop Family";

/** Textos del sitio que la familia puede cambiar desde Ajustes. */
export const TEXTOS_SITIO = {
  bajada:
    "Alimento para perros y gatos y piedras sanitarias, en tu casa. Sin cargo en Lomas del Mirador y alrededores.",
  nosotros:
    "Somos una familia de Lomas del Mirador. Vendemos alimento para perros y gatos y piedras sanitarias, y lo llevamos nosotros.\n\nTrabajamos todas las marcas: la que no tenemos, la conseguimos.",
  avisoPrecios: "Confirmamos el precio por WhatsApp antes de preparar tu pedido.",
  reparto: "Coordinamos día y horario por WhatsApp.",
  envioLejos: "Te cotizamos en el momento.",
  feriasDomingo: "Los domingos vamos rotando. Preguntanos dónde estamos.",
} as const;
export type ClaveTexto = keyof typeof TEXTOS_SITIO;

/** Entre llaves va lo que completa el sistema. */
export const TEXTOS_WHATSAPP = {
  confirmado:
    "Hola, {nombre}. Tu pedido {numero} está confirmado. Total: {total}. Podés ver los datos para transferir y subir el comprobante acá: {enlace}",
  confirmadoManual: "Hola, {nombre}. Tu pedido {numero} está confirmado. Total: {total}. {transferencia} Podés ver cómo va acá: {enlace}",
  rechazado: "Hola, {nombre}. No pudimos aprobar el comprobante del pedido {numero}: {motivo}. Podés subir otro acá: {enlace}",
  pagado: "Hola, {nombre}. Ya vimos tu pago del pedido {numero}. Lo preparamos y te avisamos cuando salga.",
  en_reparto: "Hola, {nombre}. Vamos en camino con tu pedido {numero}.",
  entregado: "Hola, {nombre}. Ya entregamos tu pedido {numero}. Gracias por comprarnos.",
  recompra:
    "Hola, {nombre}. Ya debe quedar poca comida de {producto}. ¿Te llevamos otra bolsa esta semana?\n\nSi no querés más avisos: {baja}",
} as const;
export type ClaveWhatsapp = keyof typeof TEXTOS_WHATSAPP;

/** Texto sugerido para acompañar cada pieza en Instagram. */
export const TEXTOS_PIEZAS = {
  oferta: "{producto} a {precio}. Te lo llevamos a tu casa. Pedidos por WhatsApp al {whatsapp} o en {pagina}.",
  feria: "{cuando} estamos en {lugar}, de {desde} a {hasta} h. Si querés algo puntual, escribinos antes y te lo llevamos: {whatsapp}.",
  llego: "Llegó mercadería: {productos}. Pedila por WhatsApp al {whatsapp} o en {pagina}.",
  encargo: "¿No encontrás tu marca? La conseguimos por pedido. Escribinos al {whatsapp} con la marca y el tamaño.",
  horarios: "Nuestros horarios: {horarios}. Pedidos por WhatsApp al {whatsapp}.",
  envio: "Envío sin cargo en {zonas}. ¿Estás en otro barrio? Te cotizamos en el momento: {whatsapp}.",
} as const;

export function textoSitio(sitio: Pick<Sitio, "textos">, clave: ClaveTexto): string {
  return sitio.textos[clave]?.trim() || TEXTOS_SITIO[clave];
}
