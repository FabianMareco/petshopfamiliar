import type { Feria, Fraccionado, Sitio } from "./tipos";

/** Aparte de los textos a propósito: esto lo lee el servidor y no tiene que viajar en el JavaScript del sitio. */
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
  textosPiezas: {},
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
