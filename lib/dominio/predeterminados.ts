import type { Feria, Fraccionado, Sitio } from "./tipos";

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

export const SITIO_INICIAL: Sitio = {
  id: "sitio",
  logo: null,
  fotoPortada1: null,
  fotoPortada2: null,
  fotoNosotros: null,
  whatsapp: "5491151398590",
  instagram: "petshopfamily322",
  direccion: null,
  razonSocial: null,
  cuit: null,
  correo: null,
  dataFiscalUrl: null,
  iva: null,
  horarios: [
    { dias: "Lunes a sábado", desde: "09:00", hasta: "20:00" },
    { dias: "Domingos", desde: "10:00", hasta: "14:00" },
  ],
  diasReparto: null,
  franjas: ["Cualquier horario", "A la mañana", "A la tarde"],
  minimoCompra: null,
  gananciaMinima: null,
  redondeo: 500,
  mediosPago: { transferencia: { alias: null, titular: null, plazoHoras: 24 }, efectivo: false },
  retiro: { local: false, feria: false },
  zonas: [
    ...["Lomas del Mirador", "San Justo", "La Tablada", "Tapiales", "Ramos Mejía"].map((barrio, i) => ({
      id: `zona-${i + 1}`,
      barrio,
      modo: "sin_cargo" as const,
      tarifa: null,
      nota: null,
    })),
    {
      id: "zona-6",
      barrio: "Mataderos",
      modo: "cotizar",
      tarifa: null,
      nota: "Sin cargo hasta cierto radio. Pasanos tu dirección y te confirmamos.",
    },
  ],
  textos: {},
  textosWhatsapp: {},
  diasGuardaComprobantes: 90,
  avisoKiloOcultoHasta: null,
  dejadosAsi: [],
};

export const FRACCIONADO_INICIAL: Fraccionado = { id: "fraccionado", habilitado: false, autorizacion: null };

export const FERIAS_INICIALES: Feria[] = [
  {
    id: "sabados-plaza-98",
    lugar: "Plaza 98",
    direccion: null,
    fecha: "2027-01-02",
    desde: "14:00",
    hasta: "17:00",
    nota: "Escribinos antes de venir.",
    repite: "semanal",
    suspendidas: [],
  },
];

export function textoSitio(sitio: Pick<Sitio, "textos">, clave: ClaveTexto): string {
  return sitio.textos[clave]?.trim() || TEXTOS_SITIO[clave];
}
