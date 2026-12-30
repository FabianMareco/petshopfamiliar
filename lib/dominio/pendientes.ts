import type { Fraccionado, Producto, Sitio } from "./tipos";

export interface Pendiente {
  clave: string;
  titulo: string;
  hoySeVe: string;
  /** Relativo a la base del panel. */
  ruta: string;
  /** Lo de la izquierda también es una decisión válida: se puede dejar así. */
  sePuedeDejar: boolean;
}

export function calcularPendientes(datos: {
  sitio: Sitio;
  fraccionado: Fraccionado;
  productos: Producto[];
  hayFeriaConDireccion: boolean;
  usuarios: number | null;
}): Pendiente[] {
  const { sitio: s, productos, fraccionado } = datos;
  const lista: (Pendiente | false)[] = [];
  const p = (falta: boolean, clave: string, titulo: string, hoySeVe: string, ruta: string, sePuedeDejar = false) =>
    lista.push(falta && !s.dejadosAsi.includes(clave) && { clave, titulo, hoySeVe, ruta, sePuedeDejar });

  const sinPrecio = productos.filter((x) => x.publicado && (x.precioModo === "consultar" || x.precio === null));
  const sinRevisar = productos.filter((x) => !x.precioRevisado);
  const sinEspecie = productos.filter((x) => x.especie === null);
  const sinStock = productos.filter((x) => x.stock === null);
  const sinFoto = productos.filter((x) => !x.imagen);

  p(!s.mediosPago.transferencia.alias || !s.mediosPago.transferencia.titular, "alias", "Alias y titular para transferir", "«Te pasamos los datos para transferir por WhatsApp»", "/ajustes#cobros");
  p(!s.cuit || !s.razonSocial || !s.correo || !s.direccion, "fiscales", "Nombre, domicilio, correo y CUIT", "No se muestran. La web los necesita para vender en regla", "/ajustes#fiscales");
  p(!s.dataFiscalUrl, "datafiscal", "QR de Data Fiscal", "No se muestra", "/ajustes#fiscales");
  p(s.iva === null, "iva", "«Precio sin impuestos nacionales»", "No se muestra. Preguntale al contador qué IVA corresponde", "/ajustes#fiscales");
  p(sinPrecio.length > 0, "sinprecio", `Precio de ${sinPrecio.map((x) => x.nombre).join(", ")}`, "«Consultar precio»", "/productos?ver=revisar");
  p(sinRevisar.length > 0, "revisar", `Revisar ${sinRevisar.length} ${sinRevisar.length === 1 ? "precio" : "precios"} de la planilla`, "El precio de la planilla y «Confirmamos el precio por WhatsApp»", "/productos?ver=revisar");
  p(sinEspecie.length > 0, "especie", `¿Perro o gato? ${sinEspecie.map((x) => x.nombre).join(", ")}`, "Aparecen en «Todos» y en el buscador, sin especie", "/productos?ver=especie");
  p(sinStock.length > 0, "stock", `Cantidades de ${sinStock.length} productos`, "«Consultar disponibilidad»", "/productos", true);
  p(sinFoto.length > 0, "fotos", `Fotos de ${sinFoto.length} productos`, "La bolsa dibujada con el nombre de la marca", "/productos", true);
  p(!s.logo, "logo", "Logo", "El nombre, en la tipografía del sitio", "/ajustes#negocio", true);
  p(!s.fotoPortada1 || !s.fotoPortada2 || !s.fotoNosotros, "fotosportada", "Fotos de la portada y de «Somos una familia»", "Dibujos propios", "/ajustes#fotos", true);
  p(s.zonas.some((z) => z.modo === "cotizar" && z.barrio === "Mataderos"), "mataderos", "Hasta dónde llegan en Mataderos", "«Sin cargo hasta cierto radio. Pasanos tu dirección y te confirmamos»", "/ajustes#zonas", true);
  p(true, "lejos", "Precio del envío más lejos", "«Te cotizamos en el momento», con botón a WhatsApp", "/ajustes#zonas", true);
  p(s.minimoCompra === null, "minimo", "Mínimo de compra", "Sin mínimo", "/ajustes#pedidos", true);
  p(true, "plazo", "Plazo para transferir", `${s.mediosPago.transferencia.plazoHoras} horas`, "/ajustes#cobros", true);
  p(!s.mediosPago.efectivo, "efectivo", "Efectivo al recibir", "No se ofrece", "/ajustes#cobros", true);
  p(!s.retiro.local && !s.retiro.feria, "retiro", "Retiro en el local o en la feria", "No se ofrece", "/ajustes#pedidos", true);
  p(!s.diasReparto, "reparto", "Días y horarios de reparto", "«Coordinamos día y horario por WhatsApp»", "/ajustes#pedidos");
  p(!datos.hayFeriaConDireccion, "feria", "Dirección de la feria de los sábados", "«Sábados de 14 a 17 h, en la plaza 98. Escribinos antes de venir»", "/ferias");
  p(true, "domingos", "Ferias de los domingos", "«Vamos rotando. Preguntanos dónde estamos»", "/ferias", true);
  p(!fraccionado.habilitado, "kilo", "Permiso para vender por kilo", "Solo envases cerrados", "/ajustes#kilo", true);
  p(datos.usuarios !== null && datos.usuarios < 2, "usuarios", "Usuarios de la familia", "Un solo usuario con acceso total", "/ajustes#usuarios", true);
  return lista.filter((x): x is Pendiente => x !== false);
}
