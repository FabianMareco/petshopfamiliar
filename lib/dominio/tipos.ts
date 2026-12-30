export type Especie = "perro" | "gato";
export type Etapa = "cachorro" | "adulto" | "senior";
export type Categoria = "alimento" | "piedras";
export type Disponibilidad = "en_stock" | "por_pedido" | "consultar";
export type Rol = "dueno" | "reparto";

export interface Producto {
  id: string;
  nombre: string;
  slug: string;
  marca: string | null;
  categoria: Categoria;
  especie: Especie | null;
  etapa: Etapa | null;
  contenidoKg: number;
  /** Pesos enteros. null = consultar. */
  precio: number | null;
  precioModo: "mostrar" | "consultar";
  /** Lo que se leyó en la planilla cuando no era seguro. Solo panel. */
  precioLeido: number | null;
  precioRevisado: boolean;
  precioActualizadoEl: string | null;
  /** Solo panel. */
  notaInterna: string | null;
  /** null = nadie cargó cantidades todavía. */
  stock: number | null;
  stockMinimo: number | null;
  /** Se usa solo mientras `stock` es null. */
  disponibilidad: Disponibilidad;
  imagen: string | null;
  publicado: boolean;
}

/** Colección aparte a propósito: nunca se lee para armar una página pública. */
export interface Costo {
  productoId: string;
  costoBulto: number;
  unidadesPorBulto: number;
  costoUnidad: number;
  precioKilo: number | null;
  proveedor: string | null;
  nota: string | null;
  actualizadoEl: string;
}

export interface CambioDePrecio {
  id: string;
  productoId: string;
  nombre: string;
  antes: number | null;
  despues: number | null;
  costoAntes: number | null;
  costoDespues: number | null;
  loteId: string | null;
  descripcion: string;
  usuario: string;
  fecha: string;
  deshecho: boolean;
}

export type EstadoPedido =
  | "a_confirmar"
  | "esperando_pago"
  | "comprobante_enviado"
  | "pagado"
  | "preparando"
  | "en_reparto"
  | "entregado"
  | "vencido"
  | "cancelado"
  | "no_entregado";

export type Canal = "web" | "whatsapp" | "feria" | "local";
export type MedioId = "transferencia" | "efectivo";
export type EstadoPago =
  | "pendiente"
  | "en_revision"
  | "aprobado"
  | "reintegro_pendiente"
  | "reintegrado";
export type TipoEntrega = "envio" | "retiro_local" | "retiro_feria";
export type MotivoRevision = "disponibilidad" | "precio" | "envio" | "efectivo";

export interface ItemPedido {
  productoId: string;
  nombre: string;
  contenidoKg: number;
  precio: number | null;
  cantidad: number;
  porKilo: boolean;
}

export interface PasoHistorial {
  estado: EstadoPedido;
  fecha: string;
  por: string;
  nota: string | null;
}

export interface Pedido {
  id: string;
  numero: string;
  token: string;
  estado: EstadoPedido;
  canal: Canal;
  clienteId: string;
  contacto: { nombre: string; telefono: string; email: string | null };
  entrega: {
    tipo: TipoEntrega;
    barrio: string;
    direccion: string;
    referencia: string;
    franja: string;
    /** Día asignado por la familia, AAAA-MM-DD. */
    fecha: string | null;
    orden: number;
  };
  items: ItemPedido[];
  subtotal: number | null;
  /** null = a cotizar. */
  envio: number | null;
  total: number | null;
  motivosRevision: MotivoRevision[];
  venceEl: string | null;
  pago: {
    medio: MedioId;
    estado: EstadoPago;
    monto: number | null;
    aprobadoPor: string | null;
    aprobadoEl: string | null;
    motivoRechazo: string | null;
    cobradoEnEntrega: { medio: MedioId; monto: number } | null;
  };
  stock: { estado: "libre" | "reservado" | "descontado"; cantidades: Record<string, number> };
  historial: PasoHistorial[];
  creadoEl: string;
  entregadoEl: string | null;
}

export interface CostosPedido {
  id: string;
  items: { productoId: string; costoUnidad: number | null }[];
}

export interface Reserva {
  id: string;
  porPedido: Record<string, { cantidad: number; venceEl: string | null }>;
}

export interface ArchivoGuardado {
  proveedor: "cloudinary" | "local";
  ruta: string;
  tipo: string;
  bytes: number;
}

export interface Comprobante {
  id: string;
  pedidoId: string;
  numero: string;
  clienteId: string;
  archivo: ArchivoGuardado;
  /** SHA-256 del archivo, para detectar uno repetido. */
  huella: string;
  subidoEl: string;
}

export interface Consumo {
  productoId: string | null;
  descripcion: string;
  contenidoKg: number;
  gramosPorDia: number;
  /** AAAA-MM-DD */
  ultimaCompra: string;
  terminaEl: string;
  avisadoEl: string | null;
}

export interface Cliente {
  id: string;
  /** null si lo cargó la familia o llegó desde la calculadora. */
  uid: string | null;
  nombre: string;
  email: string | null;
  telefono: string;
  direcciones: { barrio: string; direccion: string; referencia: string }[];
  mascotas: { nombre: string; especie: Especie }[];
  aceptaAvisos: boolean;
  aceptoAvisosEl: string | null;
  tokenBaja: string;
  consumos: Consumo[];
  notas: string;
  creadoEl: string;
}

export interface Encargo {
  id: string;
  marca: string;
  tipo: string;
  contenidoKg: number | null;
  contacto: { nombre: string; telefono: string };
  estado: "pendiente" | "pedido" | "llego" | "entregado" | "cancelado";
  creadoEl: string;
}

export interface Compra {
  id: string;
  proveedor: string;
  items: { productoId: string | null; encargoId: string | null; descripcion: string; cantidad: number }[];
  estado: "pedida" | "recibida" | "cancelada";
  creadaEl: string;
  recibidaEl: string | null;
}

export interface Feria {
  id: string;
  lugar: string;
  direccion: string | null;
  /** AAAA-MM-DD. Para las que se repiten, la primera fecha. */
  fecha: string;
  desde: string;
  hasta: string;
  nota: string | null;
  repite: "semanal" | null;
  suspendidas: string[];
}

export type PlantillaPieza = "oferta" | "feria" | "llego" | "encargo" | "horarios" | "envio";

export interface Pieza {
  id: string;
  plantilla: PlantillaPieza;
  titulo: string;
  texto: string;
  imagen: string | null;
  enPortada: boolean;
  creadaEl: string;
}

export interface Arrepentimiento {
  id: string;
  codigo: string;
  numeroPedido: string;
  nombre: string;
  contacto: string;
  motivo: string;
  estado: "reintegro_pendiente" | "resuelto";
  creadoEl: string;
  resueltoEl: string | null;
}

export interface Zona {
  id: string;
  barrio: string;
  modo: "sin_cargo" | "tarifa" | "cotizar";
  tarifa: number | null;
  nota: string | null;
}

export interface Horario {
  dias: string;
  desde: string;
  hasta: string;
}

/** Campo sin definir = null; la web usa su texto de reemplazo. */
export interface Sitio {
  id: "sitio";
  logo: string | null;
  fotoPortada1: string | null;
  fotoPortada2: string | null;
  fotoNosotros: string | null;
  whatsapp: string;
  instagram: string;
  direccion: string | null;
  razonSocial: string | null;
  cuit: string | null;
  correo: string | null;
  dataFiscalUrl: string | null;
  /** IVA incluido en los precios, según el contador. null = todavía no se sabe. */
  iva: number | null;
  horarios: Horario[];
  diasReparto: string | null;
  franjas: string[];
  minimoCompra: number | null;
  gananciaMinima: number | null;
  redondeo: number;
  mediosPago: {
    transferencia: { alias: string | null; titular: string | null; plazoHoras: number };
    efectivo: boolean;
  };
  retiro: { local: boolean; feria: boolean };
  zonas: Zona[];
  textos: Record<string, string>;
  textosWhatsapp: Record<string, string>;
  textosPiezas: Record<string, string>;
  diasGuardaComprobantes: number;
  avisoKiloOcultoHasta: string | null;
  /** Pendientes que la familia decidió dejar como están. */
  dejadosAsi: string[];
}

export interface Fraccionado {
  id: "fraccionado";
  habilitado: boolean;
  autorizacion: { numero: string; fecha: string; declaradoPor: string; declaradoEl: string } | null;
}

export interface Colecciones {
  productos: Producto;
  costos: Costo;
  historialPrecios: CambioDePrecio;
  pedidos: Pedido;
  pedidosCostos: CostosPedido;
  reservas: Reserva;
  comprobantes: Comprobante;
  clientes: Cliente;
  encargos: Encargo;
  compras: Compra;
  ferias: Feria;
  piezas: Pieza;
  arrepentimientos: Arrepentimiento;
  configuracion: Sitio | Fraccionado;
  contadores: { ultimo: number };
  idempotencia: { pedidoId: string };
  limites: { cuenta: number; hasta: string };
}
export type Coleccion = keyof Colecciones;
