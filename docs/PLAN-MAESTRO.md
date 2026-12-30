# Pet Shop Family: plan maestro

Sitio público, sistema de pedidos con reparto y panel de gestión.
Desarrollo: Fabián Mareco, Soluciones Digitales a Medida. Versión 3, 30 de diciembre de 2026.

**[EDITABLE]** marca lo que todavía no está definido. Nada de eso frena el desarrollo: arranca con el valor inicial de la sección 14 y la familia lo cambia desde el panel.

---

## 1. El negocio

**Qué es.** Un emprendimiento familiar que vende alimento balanceado para perros y gatos y piedras sanitarias en Lomas del Mirador. Trabaja todas las marcas: la que no tiene en stock, la consigue por pedido.

**Cómo funciona hoy.** Los precios están en planillas a mano, con costos corregidos encima. La lista y los pedidos van por WhatsApp. El Instagram (@petshopfamily322) recién empieza: unos 13 seguidores y 6 publicaciones, casi todas de ferias.

| Dato | Valor | Fuente |
|---|---|---|
| WhatsApp | 11 5139-8590 → `wa.me/5491151398590` | Planilla |
| Horario | Lunes a sábado de 9 a 20 h, domingos de 10 a 14 h | Audio de Marta |
| Envío sin cargo | Lomas del Mirador, San Justo, La Tablada, Tapiales, Ramos Mejía y Mataderos hasta cierto radio **[EDITABLE]** | Audio |
| Envío con costo | Más lejos. En la web: «Te cotizamos en el momento», por WhatsApp **[EDITABLE]** | Audio |
| Feria fija | Sábados de 14 a 17 h en la «plaza 98» **[EDITABLE: dirección]** | Audio |
| Ferias rotativas | Domingos, en distintos lugares (Tapiales, La Tablada). Vuelven cerca de febrero de 2027 **[EDITABLE]** | Audio |

**Qué se pierde hoy**

1. Quien los conoce en una feria no tiene dónde ver precios ni cómo volver a comprar.
2. Un cliente de balanceado compra lo mismo todos los meses, pero nadie le avisa cuando se le termina la bolsa.
3. Cada aumento obliga a rehacer cuentas a mano, y un error se come el margen.
4. Los repartos se organizan de memoria.

## 2. Objetivo y cómo medirlo

Que un vecino que los conoció una vez vuelva a comprar todos los meses, y que la familia maneje todo desde el celular.

**Métrica principal:** pedidos entregados por semana.
**Métrica de apoyo:** porcentaje de clientes que vuelven a comprar dentro de los 60 días.

Las dos se ven en el inicio del panel. Las visitas no son un objetivo.

## 3. Venta por kilo: apagada en la web, con aviso en el panel

Marta vende bolsa cerrada y también por kilo fraccionado. No se sabe si tienen la autorización que hace falta, así que **la web sale con envases cerrados y el panel lo explica**.

La norma vigente es la Resolución SENASA 1415/2024. Su Anexo IV (ítem 14) prohíbe fraccionar alimento para animales en los puntos de venta minorista, salvo autorización expresa de SENASA. El Anexo VIII clasifica como infracción muy grave la venta fraccionada a partir de un envase original sin esa autorización.

### Cómo funciona

- Los precios por kilo de la planilla se cargan en el panel, donde se ven y se editan. **No salen en la web.**
- El interruptor «Mostrar venta por kilo» arranca apagado.
- Para encenderlo hay que leer el aviso, marcar «Tenemos la autorización de SENASA» y cargar su número y fecha. Se guarda quién lo hizo y cuándo. Se puede apagar en cualquier momento.
- Cerrar el aviso no enciende nada. El servidor rechaza el cambio si falta la declaración.
- Con el interruptor encendido, el kilo aparece en la web como otra presentación del producto y se puede pedir.

### Texto del aviso (en Hoy, Productos y Ajustes)

> **Venta por kilo: hace falta un permiso**
> SENASA no permite abrir una bolsa y venderla por kilo en un comercio, salvo que lo haya autorizado. Hacerlo sin permiso es una infracción muy grave.
> Por eso la página muestra solo bolsas cerradas.
> **¿Ya tienen el permiso?** Carguen el número y la venta por kilo aparece en la página.
> **¿No lo tienen?** Consulten a SENASA cómo pedirlo. Mientras tanto, pueden ofrecer bolsas chicas cerradas de fábrica.
> [Cargar permiso] [Leer la norma]

En Hoy se puede minimizar por 30 días. En Productos y en Ajustes queda siempre visible mientras no haya permiso cargado.

**Alternativa comercial:** presentaciones cerradas de 1,5 kg, 3 kg o 7,5 kg de las marcas que más se venden. El catálogo ya admite varias presentaciones por producto.

## 4. Lo que muestran los números de Marta

En sus planillas, la columna «Stock» en realidad es la ganancia por kilo. Se recalcularon los 28 productos y las cuentas coinciden en casi todos.

- **La ganancia por bolsa cerrada de alimento varía mucho**, según el producto. *(Montos y porcentajes tachados: este repositorio es público. Están en la copia privada del plan.)*
- **El envío gratis sale de esa ganancia.** Llevar una sola bolsa puede costar más de lo que rinde. Por eso el panel agrupa entregas por zona y permite fijar un mínimo, que arranca sin definir **[EDITABLE]**.
- **No hay datos de stock real.** Todo arranca como «Consultar disponibilidad» hasta que carguen cantidades.

Datos iniciales:

- `data/productos.json`: 28 productos, sin costos. Tres salen con «Consultar precio» porque no se lee con seguridad (Old Prince, Excellent Perro Raza Pequeña y Maintenance Gato Adulto). El panel muestra el valor que se leyó, para confirmarlo con un toque.
- `data/costos.privado.json`: costos, unidades por bulto y precios por kilo de la planilla. **Fuera de Git.**

Las planillas no tienen fecha. Mientras un precio no esté revisado, el panel lo lista en «Revisar precios», donde se confirma con un toque, y la web aclara: «Confirmamos el precio por WhatsApp antes de preparar tu pedido».

---

## 5. Dirección de diseño

### Punto de partida

Mezcla de dos sitios de Fabián:

- **De MUEVETE** (`plataformamuevete.vercel.app`), la energía: titular enorme con fotos en forma de cápsula metidas entre las palabras, marquesina, bloques claros y oscuros alternados, filtros tipo chip y nombre gigante en el pie.
- **De Thalía** (`turnosthaliamareco.vercel.app/turnos`), la calidez y el orden: presentación en primera persona, políticas en tres columnas cortas, dudas por WhatsApp al final y crédito en el pie.

No es una copia. MUEVETE es nocturno y Thalía es delicada; un pet shop de barrio es de día, directo y con humor.

### Tokens iniciales

El azul y el naranja salen de la papelería que ya usa la familia. Hasta tener el logo original se usa el nombre compuesto en la tipografía del sitio. El logo se sube desde Ajustes **[EDITABLE]**.

| Token | Valor | Uso |
|---|---|---|
| `tinta` | `#12183A` | Texto, bloques oscuros, pie |
| `azul` | `#2F45C5` | Acción principal, con texto blanco (7,6:1) |
| `naranja` | `#FF7A1A` | Bloques y etiquetas, siempre con texto `tinta` (6,6:1) |
| `nube` | `#F5F6FA` | Fondo |
| `blanco` | `#FFFFFF` | Tarjetas, fichas |
| `gris` | `#5A6080` | Texto secundario (5,7:1) |

El naranja sobre `nube` da 2,4:1: no sirve para texto.

**Tipografía:** Familjen Grotesk 700 para títulos y Atkinson Hyperlegible Next para texto y panel, que es muy legible en pantallas chicas. Números tabulares en los precios.

### Elemento de firma: la bolsa que se vacía

Una bolsa ilustrada en SVG, propia y sin marca, con el nivel de alimento visible.

- En el inicio baja a medida que se hace scroll y llega casi vacía a la calculadora «¿Cuánto te dura la bolsa?».
- En la calculadora, el nivel responde a lo que carga el cliente.
- En el seguimiento del pedido, se llena de «Recibido» a «Entregado».
- En el panel, marca qué clientes están por quedarse sin alimento.

Es el mismo objeto en todos lados y explica el negocio sin texto: cuando se termina, ellos la reponen.

### Prohibido

Huellitas repartidas por el fondo, degradés violetas, tarjetas dentro de tarjetas, emojis como íconos, fotos de stock de familias sonrientes, contadores inventados («+500 clientes») y reseñas inventadas. Si no hay reseñas reales, no hay sección de reseñas.

### Movimiento

Entradas de menos de 300 ms con `ease-out`, solo `transform` y `opacity`. Una sola animación protagonista: la bolsa. En el panel, casi nada. Con `prefers-reduced-motion`, la bolsa muestra su estado final.

---

## 6. Sitio público

| Ruta | Contenido |
|---|---|
| `/` | Inicio |
| `/productos` | Catálogo con filtros y buscador |
| `/productos/[slug]` | Ficha con presentaciones y precio |
| `/carrito` | Carrito y total estimado |
| `/finalizar` | Ingreso con Google, entrega y confirmación |
| `/mis-pedidos` | Historial y «Repetir pedido» |
| `/mis-pedidos/[id]` | Estado, datos para transferir y comprobante |
| `/seguimiento/[token]` | Estado resumido, para compartir por WhatsApp |
| `/ferias` | Dónde encontrarlos |
| `/nosotros` | Quiénes son |
| `/envios` | Zonas, costos y formas de pago |
| `/arrepentimiento`, `/terminos`, `/privacidad` | Legales (sección 11) |

### Inicio, en orden

1. **Titular:** «¿Queda poca comida? [foto] Te la llevamos [foto]». Bajada: «Alimento para perros y gatos y piedras sanitarias, en tu casa. Sin cargo en Lomas del Mirador y alrededores.» Botones: **Ver productos** y **Pedir por WhatsApp**.
2. **Marquesina** con las marcas que venden, en texto. Sin logos ajenos.
3. **¿Para quién es?** Selector grande: Perro, Gato, Piedras. Lleva al catálogo filtrado.
4. **¿Cuánto te dura la bolsa?** Calculadora: kilos y gramos por día, que el cliente lee en su envase. Resultado: «Te dura unos 42 días» y la opción «Avisame antes de que se termine».
5. **¿No está tu marca?** «La que no tenemos, la conseguimos.» Formulario corto: marca, tipo y tamaño. Entra al panel como pedido especial.
6. **Hasta dónde llegamos.** Lista de zonas con envío sin cargo y buscador por barrio. Si el barrio no está: «¿Estás más lejos? Te cotizamos en el momento», con botón a WhatsApp y el barrio ya escrito en el mensaje.
7. **Nos vemos en la feria.** Próxima fecha cargada en el panel. Si no hay ninguna confirmada: «Los fines de semana solemos estar en ferias de la zona. Preguntanos dónde nos encontrás», con botón a WhatsApp.
8. **Somos una familia.** Dos o tres frases y una foto del local, los productos o las manos trabajando. Sin nombres.
9. **Últimas publicaciones.** Tres piezas elegidas desde el panel, con enlace al Instagram.
10. **Pie:** horarios, WhatsApp, Instagram, zonas, legales, nombre en grande y «Desarrollado por Soluciones Digitales a Medida · Fabián Mareco, Full Stack Web Developer», con enlace.

En celular, una barra fija abajo muestra el pedido actual y el total.

### Catálogo

- Filtros: especie, etapa, marca, tamaño y disponibilidad. Quedan en la URL para poder compartirlos.
- Buscador que tolera errores de escritura («pedigri», «cat chau», «wiskas»).
- Tarjeta: foto, marca, nombre, kilos, precio y botón **Agregar**. Sin foto propia, se usa la bolsa ilustrada con el nombre de la marca.
- Estados: **En stock**, **Por pedido** y **Consultar**. Lo que no tiene stock no se esconde: se puede encargar.
- Fecha visible: «Precios actualizados el 30 de diciembre».

---

## 7. Tienda y pedido

Una tienda completa con **pago por transferencia y aprobación manual**: el cliente transfiere, sube el comprobante y la familia lo aprueba. No hay cobro automático en esta versión.

### Cuenta del cliente

- Mirar, buscar y armar el carrito no pide cuenta.
- Para confirmar, **Ingresar con Google**. Nombre y correo vienen de la cuenta; el WhatsApp y la dirección se cargan una vez y quedan guardados.
- El correo tiene que estar verificado por Google. La sesión se valida en el servidor.
- **Navegador de Instagram:** Google bloquea el ingreso dentro de las apps que abren enlaces en su propia ventana, y mucha gente va a llegar desde ahí. Detectarlo y mostrar «Abrí esta página en tu navegador», con botón para copiar el enlace. El carrito viaja en el enlace para no perderse.
- **Sin cuenta de Google:** «Pedir por WhatsApp» envía el carrito escrito en el mensaje. La familia lo carga a mano en el panel.

### Recorrido

1. **Arma el carrito.**
2. **Ingresa con Google** y completa WhatsApp, barrio, dirección, referencias y franja preferida. La opción de retirar en el local o en la feria existe y arranca apagada **[EDITABLE]**.
3. **Confirma.** El servidor recalcula todo y guarda el pedido con su número (`PSF-0042`).
4. **La familia lo revisa** si hace falta: disponibilidad, un precio sin revisar o un envío a cotizar. Cierra el total y avisa. Si todo está en stock, con precio revisado y envío sin cargo, este paso se salta.
5. **Transfiere.** Ve el alias, el titular y el monto exacto, con botones para copiar. Tiene 24 horas, configurable.
6. **Sube el comprobante** (foto, captura o PDF).
7. **La familia lo aprueba o lo rechaza** con un motivo. Recién ahí se prepara.
8. **Reparto y entrega.**

Si el barrio está fuera de zona: «Envío: te lo cotizamos en el momento». Nunca se suma un número inventado ni se pide transferir un total sin cerrar.

### Estados

```
a_confirmar → esperando_pago → comprobante_enviado → pagado → preparando → en_reparto → entregado
```

- Comprobante rechazado: vuelve a `esperando_pago`, con el motivo a la vista.
- Salidas: `vencido` (pasó el plazo sin comprobante), `cancelado`, `no_entregado`.
- Cancelado después de pagar: queda `reintegro_pendiente` hasta que la familia marque la devolución.
- **Efectivo al recibir** existe como medio de pago y arranca apagado **[EDITABLE]**. Si lo encienden, esos pedidos van de `a_confirmar` a `preparando`.

### Aprobar un comprobante

En el panel se ve el comprobante grande, al lado del monto esperado, y dos botones: **Aprobar** y **Rechazar**. Arriba, siempre:

> Antes de aprobar, fijate en tu cuenta que la plata haya entrado. Un comprobante se puede falsificar.

Se guarda quién aprobó y cuándo. Solo aprueba el rol `dueno`. El sistema avisa si el mismo archivo ya se usó en otro pedido.

### Preparado para crecer

- Los cobros pasan por una interfaz `MedioDePago` con `iniciar()`, `confirmar()` y `reintegrar()`. Hoy hay dos implementaciones, `transferencia` y `efectivo`. **Mercado Pago** se agrega después como una tercera, sin tocar los estados ni el panel.
- Los datos cuelgan de `comercios/{comercioId}`, con un solo comercio cargado. El mismo sistema puede servir para otro negocio sin migrar nada.

### Reglas

- El stock se **reserva** al pasar a `esperando_pago` y se descuenta al aprobar, dentro de una transacción. Si vence o se cancela, se libera.
- El vencimiento se calcula al consultar: un pedido vencido cuenta como libre aunque nadie haya entrado al panel.
- El pedido guarda una copia del nombre, precio y costo de cada producto. Un aumento posterior no lo modifica.
- Un doble toque no crea dos pedidos (clave de idempotencia).
- Cada cliente ve solo sus pedidos y comprobantes; lo verifica el servidor en cada consulta.
- Límite de pedidos por cuenta y por IP.

### Mientras no carguen el alias

La tienda funciona igual: en el paso 5 dice «Te pasamos los datos para transferir por WhatsApp», con botón y número de pedido. El comprobante se sube en el mismo lugar **[EDITABLE]**.

## 8. Panel

Se usa parado, con una mano y atendiendo gente. Todo lo frecuente queda a dos toques.

**Roles:** `dueno` ve todo. `reparto` ve solo las entregas del día, sin costos ni ganancias.

### 8.1 Hoy
Pedidos para confirmar, comprobantes para revisar, envíos para cotizar, entregas del día, clientes para avisar, productos con poco stock y próxima feria.

**Para completar:** una tarjeta con lo que falta definir (sección 14). Cada renglón dice qué se muestra hoy en la web y lleva directo al campo. Al completarlo, desaparece.

### 8.2 Pedidos
Lista por estado con un botón que avanza al paso siguiente. Primero lo que espera a la familia: **para confirmar** y **comprobantes para revisar**. Cada paso ofrece **Avisar por WhatsApp** con el mensaje listo. Carga manual para lo que llega por teléfono o en la feria, que hoy es la mayoría.

### 8.3 Reparto
Entregas del día agrupadas por zona y ordenables a mano. Cada una tiene **Abrir en Maps**, **Voy en camino**, **Entregado** y cuánto se cobró y cómo. Al cerrar, total en efectivo y total por transferencia.

### 8.4 Productos y precios
Reemplaza la planilla de papel.

- Costo, precio, ganancia en pesos y en porcentaje, calculados solos.
- **Aumento por marca:** elegir marca, poner el porcentaje, ver el antes y el después, y aplicar. Redondeo a $ 500 configurable.
- Alerta cuando la ganancia baja del mínimo que definan.
- Historial de cambios, con opción de deshacer el último aumento.
- Productos por bulto (6 bolsas de piedras): se carga el costo del bulto y calcula el de la unidad.
- Exportar la lista a imagen y a texto para WhatsApp, sin costos.

### 8.5 Compras
Lo que hay que pedirle al proveedor: productos bajo el mínimo más encargos de clientes. Cuando llega la mercadería, se marca recibida y suma stock.

### 8.6 Clientes
Datos, mascotas, historial y consumo estimado. **Para avisar hoy** lista a quienes se les termina la bolsa en los próximos días, solo si aceptaron recibir avisos. Un toque abre WhatsApp con: «Hola, Ana. Ya debe quedar poca comida de Pedigree. ¿Te llevamos otra bolsa esta semana?»

### 8.7 Ferias
Fecha, horario, lugar y nota. Se pueden repetir todos los sábados y suspender una fecha. Al guardar, ofrece crear la historia.

### 8.8 Historias y publicaciones
Generador de piezas, con la experiencia del de Despensa San Ignacio.

- Plantillas: **Oferta**, **Hoy estamos en la feria**, **Llegó mercadería**, **Lo conseguimos por pedido**, **Horarios**, **Envío sin cargo**.
- Formatos: historia 1080 × 1920 y publicación 1080 × 1350.
- Toma producto, precio y feria del sistema; nada se escribe dos veces.
- Descarga o comparte directo al celular y sugiere el texto de la publicación con plantillas editables.
- Calendario semanal sugerido: lunes, producto; miércoles, zonas de envío; viernes, feria del sábado; sábado, historia desde la feria.

Publicar automáticamente en Instagram queda para más adelante.

### 8.9 Números
Ventas, ganancia, productos más vendidos, ventas por zona y clientes que vuelven, por semana y por mes.

### 8.10 Ajustes
Logo, datos del negocio, horarios, zonas y tarifas, mínimo de compra, medios de pago, retiro, permiso de SENASA, textos del sitio y de WhatsApp, y usuarios. Todo lo marcado **[EDITABLE]** en este plan se cambia acá, sin tocar código. Cada campo vacío muestra qué texto usa la web mientras tanto.

---

## 9. Arquitectura

| Pieza | Elección |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript estricto. Instalar el último parche: en diciembre salió una actualización de seguridad |
| Estilos | Tailwind CSS 4 con `@theme` |
| Datos | Firestore, solo desde el servidor |
| Acceso | Firebase Auth con cookie de sesión verificada en el servidor. Clientes: Google. Familia: email y contraseña, con rol en custom claims. Entrar con Google nunca da acceso al panel |
| Comprobantes | Cloudinary con acceso autenticado y enlaces firmados que vencen. JPG, PNG, WebP o PDF, hasta 5 MB, con el tipo verificado por contenido. El plan gratuito bloquea la entrega de PDF: habilitarla en Settings > Security, o mostrar la primera página como imagen |
| Imágenes | Cloudinary, subida firmada desde el servidor y loader propio para `next/image` |
| Hosting | Netlify, plan gratuito, con su adaptador para Next.js |
| Validación | Zod en cada acción del servidor |
| Pruebas | Vitest para precios, márgenes, envío y duración; Playwright para el pedido completo |

**Todo arranca gratis y sin tarjeta**

| Servicio | Plan inicial | Límite que importa |
|---|---|---|
| Netlify | Free | 300 créditos por mes. Una publicación a producción gasta 15 y cada GB de tráfico, 20 |
| Firebase (Firestore y Auth) | Spark | Cuotas diarias de lectura y escritura |
| Cloudinary | Free | 25 créditos por mes |

- **Por qué no Vercel:** su plan gratuito es solo para uso personal o no comercial, y este sitio vende. Netlify admite proyectos comerciales en el suyo.
- **Por qué no Firebase Storage:** exige el plan Blaze, con tarjeta.
- **Cuenta de Netlify exclusiva para este proyecto.** Si se acaban los créditos, se pausan todos los sitios de la cuenta hasta el mes siguiente.
- **Cuidar los créditos:** trabajar en ramas con vistas previas, que no gastan créditos de publicación, y pasar a producción pocas veces. Las fotos salen de Cloudinary, no de Netlify. Catálogo en caché, renovado solo cuando cambia algo en el panel.
- No usar funciones exclusivas de Vercel ni de Netlify, para poder mudarlo sin reescribir.

**Qué paga la familia si quiere:** Netlify Personal (US$ 9 por mes, 1.000 créditos) y dominio `.com.ar` ($ 8.500 por año, a nombre de ellos, con su clave fiscal). Fabián no paga ninguno de los dos.

### Modelo de datos

Todo cuelga de `comercios/petshopfamily/`.

```
productos/{id}      nombre, slug, marca, categoria, especie, etapa, contenidoKg,
                    precio (null = consultar), precioModo, precioRevisado, notaInterna, precioActualizadoEl, stock (null = sin cargar), stockMinimo,
                    disponibilidad: en_stock | por_pedido | consultar, imagen, publicado
costos/{productoId} costoBulto, unidadesPorBulto, costoUnidad, precioKilo, proveedor, actualizadoEl
historialPrecios/{id} productoId, antes, despues, loteId, usuario, fecha
pedidos/{id}        numero, token, estado, canal: web | whatsapp | feria | local, clienteId,
                    contacto {nombre, telefono}, entrega {tipo, barrio, direccion, referencia, franja, fecha},
                    items [{productoId, nombre, contenidoKg, precio, cantidad}],
                    subtotal, envio (null = a cotizar), total, venceEl,
                    pago {medio, estado, monto, aprobadoPor, aprobadoEl, motivoRechazo},
                    historial [], creadoEl
comprobantes/{id}   pedidoId, clienteId, archivo, huella, subidoEl
pedidosCostos/{pedidoId} costos congelados por ítem
clientes/{id}       uid (null si lo cargó la familia), nombre, email, telefono, direcciones [], mascotas [{nombre, especie}],
                    aceptaAvisos, consumos [{productoId, gramosPorDia, ultimaCompra, terminaEl}]
encargos/{id}       marca, tipo, contenidoKg, contacto, estado
compras/{id}        proveedor, items [], estado, recibidaEl
ferias/{id}         lugar, direccion, fecha, desde, hasta, nota, suspendida
piezas/{id}         plantilla, datos, imagen, enPortada, creadaEl
configuracion/sitio logo, direccion, cuit, horarios, minimoCompra, mediosPago {transferencia {alias, titular, plazoHoras}, efectivo}, retiro,
                    zonas [{barrio, modo: sin_cargo | tarifa | cotizar, tarifa}],
                    textos, textosWhatsapp
                    (campo sin definir = null, y la web usa su texto de reemplazo)
configuracion/fraccionado habilitado: false,
                    autorizacion {numero, fecha, declaradoPor, declaradoEl}
contadores/pedidos  ultimo
```

`costos` y `pedidosCostos` están separados a propósito: un error en una consulta pública no puede filtrar un margen.

### Cálculos

```
gananciaUnidad   = precio - costoUnidad
gananciaPorc     = gananciaUnidad / precio
duracionDias     = floor(contenidoKg * 1000 / gramosPorDia)
terminaEl        = fechaEntrega + duracionDias
avisarEl         = terminaEl - 5 días
```

---

## 10. Privacidad y seguridad

- Pedir solo lo necesario para entregar.
- Los avisos de recompra van con casilla sin marcar por defecto y con opción de baja.
- Los comprobantes tienen datos bancarios: solo los ven quien los subió y el rol `dueno`. Se borran 90 días después de la entrega, configurable.
- Los enlaces de seguimiento usan un token aleatorio y no muestran la dirección completa ni el teléfono.
- El contador de pedidos y el descuento de stock van en transacciones.
- Copia de seguridad semanal de Firestore.
- **Prueba automática obligatoria:** recorrer las páginas públicas y fallar si aparece `costo`, `ganancia` o `margen` en el HTML o en las respuestas.

## 11. Lo legal que toca a la web

Información general, no asesoramiento. Que lo revise el contador de la familia.

- **Precios:** en pesos, importe final, con la leyenda «Precio sin impuestos nacionales» (Resolución 4/2025).
- **Botón de arrepentimiento:** visible en el primer acceso y sin registro. El cliente tiene 10 días corridos y debe recibir un código dentro de las 24 h (Disposición 954/2025). Como ahora la compra se hace en la web, corresponde ponerlo. La solicitud crea un `reintegro_pendiente` en el panel.
- **Datos del vendedor:** nombre, domicilio, correo y CUIT visibles antes de confirmar, más el QR de Data Fiscal. Los campos arrancan vacíos y aparecen en «Para completar» con un aviso: la web los necesita para vender en regla **[EDITABLE]**.
- **Datos personales:** aviso antes de enviar el formulario e inscripción de la base ante la AAIP (Ley 25.326).
- **Fraccionado:** sección 3.

---

## 12. Fases para Claude Code

**Preparación**

```bash
npx create-next-app@latest pet-shop-family
cd pet-shop-family
npx impeccable install
npx skills@latest add emilkowalski/skills
```

Copiar `CLAUDE.md` a la raíz (si `create-next-app` ya creó uno, sumar este contenido), `PLAN-MAESTRO.md` a `docs/` y los dos JSON a `data/`. **Antes del primer commit**, agregar `data/costos.privado.json` al `.gitignore`.

### Prompt único: ejecuta todo de corrido

```
Leé CLAUDE.md y docs/PLAN-MAESTRO.md completos y construí el proyecto entero, de la fase 0 a la 6,
sin esperar mi aprobación entre fases.

- Lo que no esté definido no te frena: usá los valores iniciales de la sección 14, dejalo editable
  desde el panel y mostralo en «Para completar». No inventes datos del negocio.
- La venta por kilo sale apagada, con el aviso y el flujo de permiso de la sección 3.
- La tienda cobra por transferencia, con comprobante y aprobación manual (sección 7). No integres
  Mercado Pago ahora: dejá lista la interfaz.
- Si faltan claves de Firebase, Cloudinary o Netlify, seguí con el emulador de Firebase y archivos
  locales, y dejá .env.example completo con instrucciones para conseguir cada clave.
- En la fase 0 elegí vos la mejor dirección visual dentro de la sección 5, hacele una crítica con
  /impeccable critique, corregila y seguí.
- Al cerrar cada fase corré las verificaciones, hacé un commit y anotá en docs/DECISIONES.md qué
  decidiste y por qué. Si algo falla, arreglalo antes de pasar a la siguiente.
- No publiques en producción ni crees cuentas. Al terminar, dame los pasos para hacerlo.

Al final mostrame: cómo correrlo, capturas del inicio, el catálogo, el pedido y el panel a 380 px y
1440 px, las decisiones importantes y lo que quedó en «Para completar».
```

Si la sesión se corta: «Leé docs/DECISIONES.md y el historial de Git, y seguí desde la última fase cerrada».

Los prompts que siguen son los mismos pasos por separado, para rehacer o ajustar una fase.

### Fase 0: base y plan visual

```
Leé CLAUDE.md y docs/PLAN-MAESTRO.md completos. Corré /impeccable init con el contexto de las
secciones 1, 2 y 5. Configurá el proyecto: TypeScript estricto, tokens en globals.css, tipografías,
Vitest, Playwright y .gitignore. Verificá que data/costos.privado.json no esté versionado.
Después presentame el plan visual: tokens finales, wireframe del inicio y del panel a 380 px y a
1440 px, y tres bocetos en SVG de la bolsa que se vacía. Elegí el mejor y explicá por qué.
```
**Listo cuando:** los tokens y wireframes están en `docs/` y `git ls-files` no muestra el archivo de costos.

### Fase 1: sitio y catálogo

```
Fase 1 del plan (secciones 5 y 6). Construí el inicio, el catálogo con filtros en la URL y buscador
tolerante a errores, la ficha, /ferias, /nosotros y /envios. Los datos salen de data/productos.json
a través de una capa lib/repositorio que después pasará a Firestore sin tocar las páginas. El botón
de pedido arma el mensaje de WhatsApp. Usá emil-design-eng solo para la bolsa y las transiciones.
Al final corré /impeccable critique sobre el inicio y corregí lo que encuentre.
```
**Listo cuando:** se puede buscar «pedigri», llegar al producto y escribir por WhatsApp desde un celular. Los tres productos sin precio seguro dicen «Consultar precio». Esta versión ya se le puede mostrar a Marta.

### Fase 2: pedidos

```
Fase 2 del plan (secciones 7, 9 y 10). Conectá Firestore con Admin SDK, reglas que niegan todo y un
script de carga inicial para productos y costos. Implementá carrito, ingreso con Google, finalizar
compra, cálculo de envío, creación del pedido en el servidor, número correlativo por transacción,
estados, reserva de stock, subida del comprobante, /mis-pedidos con «Repetir pedido» y seguimiento.
El cobro va detrás de la interfaz MedioDePago, con transferencia y efectivo. Resolvé el ingreso desde
el navegador de Instagram. Escribí pruebas de precio manipulado, doble envío, barrio fuera de zona,
stock insuficiente, pedido vencido, comprobante repetido y un cliente intentando ver el pedido de otro.
```
**Listo cuando:** un pedido cambiado desde el navegador se guarda con el precio correcto, se puede subir un comprobante desde el celular y ningún cliente accede a pedidos ajenos.

### Fase 3: panel, parte 1

```
Fase 3 del plan (secciones 3, 8.1 a 8.4, 8.10 y 14). Login, roles, Hoy, Pedidos con revisión de comprobantes, Reparto, Productos y
precios, Ajustes, «Para completar» y el aviso de venta por kilo con su flujo de permiso. Diseñá para 380 px y una mano. El aumento por marca muestra el antes y el después
y se puede deshacer. Probá con el rol reparto que no reciba costos en ninguna respuesta.
```
**Listo cuando:** Marta carga un pedido telefónico en menos de un minuto y aumenta una marca sin ayuda. Un intento de mostrar el kilo sin cargar el permiso es rechazado por el servidor, aunque se llame a la acción a mano.

### Fase 4: clientes, compras y ferias

```
Fase 4 del plan (secciones 8.5, 8.6, 8.7 y 8.9). Clientes con consumo estimado y lista «Para avisar
hoy», encargos y compras, ferias con repetición y suspensión, y Números. Conectá la calculadora del
inicio con el aviso de recompra, con consentimiento explícito.
```
**Listo cuando:** una compra de 15 kg a 350 g por día aparece para avisar en la fecha correcta (dura 42 días, avisa en el 37).

### Fase 5: historias y publicaciones

```
Fase 5 del plan (sección 8.8). Generador con Canvas, seis plantillas y dos formatos, con datos del
sistema. En celular usá Web Share y, si no está disponible, descarga. Revisá la nitidez con distintas
densidades de pantalla y precios de cuatro a siete cifras.
```
**Listo cuando:** una historia de oferta sale del celular en menos de un minuto y sin escribir el precio.

### Fase 6: salida

```
Fase 6 del plan (secciones 9, 10 y 11). Páginas legales, metadatos, sitemap, datos estructurados de
negocio local y producto, imagen para compartir, 404 útil y prueba de fuga de costos. Accesibilidad AA
y Lighthouse móvil de 90 o más. Corré /impeccable harden y /impeccable polish. Configurá
Netlify para la versión instalada y estimá los créditos por mes. Después armá /demo: el panel con datos inventados,
sin conexión a los datos reales, para mostrar el proyecto en el portfolio.
```
**Listo cuando:** funciona en local y queda listo para una vista previa de Netlify, ningún campo vacío deja un hueco en la web y la prueba de fuga de costos pasa. Antes de difundirla, Marta revisa los precios desde el panel.

---

## 13. Hacer crecer el negocio

La web sola no trae gente. Lo que mueve pedidos, de más a menos urgente:

1. **QR en cada bolsa entregada:** «Escaneá y pedí la próxima». Es el canal más barato, porque llega a quien ya compró.
2. **Cartel con QR en la feria,** con «Te lo llevamos a tu casa sin cargo».
3. **Perfil de Empresa en Google** con zona de servicio, horarios y fotos. Pedir una reseña después de cada entrega.
4. **WhatsApp Business** con mensaje de bienvenida y enlace al catálogo.
5. **Instagram:** tres publicaciones por semana con el generador. Mostrar entregas, mascotas de clientes con permiso y la feria.
6. **Presentaciones chicas cerradas,** para quien no puede pagar una bolsa grande.

### Para el portfolio de Fabián

- Crédito con enlace en el pie.
- Caso en Soluciones Digitales a Medida: cómo trabajaban, qué se rompía, qué se hizo y qué cambió, con números reales a los 60 días y permiso de la familia.
- Mostrar siempre `/demo`, nunca el panel real.

### Qué se regala y qué no

| | Primer año | Después |
|---|---|---|
| Desarrollo | Regalo | |
| Soporte | Regalo, 1 año desde la publicación | Opcional, precio familia: US$ 20 por mes |
| Hosting | Gratis con límite | Gratis, o US$ 9 por mes si crece; lo paga la familia |
| Dominio propio | Opcional, $ 8.500 por año; lo paga la familia | Igual |

El soporte cubre arreglos, actualizaciones, copia semanal, dudas por WhatsApp y hasta una hora de cambios por mes. Las funciones nuevas se cotizan aparte. Está explicado para ellos en el documento «Pet Shop Family: la web y qué incluye».

---

## 14. Lo no definido: valores iniciales editables

Ninguno frena el desarrollo. Cada uno arranca así, aparece en «Para completar» y se edita desde el panel.

| Dato | Qué muestra la web al empezar | Dónde se edita |
|---|---|---|
| Logo | El nombre, en la tipografía del sitio | Ajustes |
| Fotos | Bolsa ilustrada con el nombre de la marca | Productos |
| Precios de Old Prince, Excellent Perro Raza Pequeña y Maintenance Gato Adulto (15 kg) | «Consultar precio» | Productos |
| Los demás precios | El de la planilla y «Confirmamos el precio por WhatsApp» | Productos, «Revisar precios» |
| Old Prince, Sabrosito y Estampa: ¿perro o gato? | Aparecen en «Todos» y en el buscador, sin especie | Productos |
| Stock | «Consultar disponibilidad» | Productos |
| Dirección | «Lomas del Mirador», sin calle | Ajustes |
| Mataderos | «Sin cargo hasta cierto radio. Pasanos tu dirección y te confirmamos» | Zonas |
| Envío más lejos | «Te cotizamos en el momento» y botón de WhatsApp | Zonas |
| Mínimo de compra | Sin mínimo | Ajustes |
| Alias y titular para transferir | «Te pasamos los datos para transferir por WhatsApp» | Ajustes |
| Plazo para transferir | 24 horas | Ajustes |
| Efectivo al recibir | No se ofrece | Ajustes |
| Retiro en local o feria | No se ofrece | Ajustes |
| Días y horarios de reparto | «Coordinamos día y horario por WhatsApp» | Ajustes |
| Feria de los sábados | «Sábados de 14 a 17 h, en la plaza 98. Escribinos antes de venir» | Ferias |
| Ferias de los domingos | «Vamos rotando. Preguntanos dónde estamos» | Ferias |
| CUIT y datos fiscales | Ocultos, con aviso en el panel | Ajustes |
| Permiso para venta por kilo | Solo envases cerrados | Ajustes, sección 3 |
| Usuarios | Un usuario `dueno`; los demás se invitan | Ajustes |

## 15. Fuentes

- Dos audios de Marta (26 de diciembre) y dos planillas manuscritas.
- SENASA, Resolución 1415/2024: https://servicios.infoleg.gob.ar/infolegInternet/anexos/405000-409999/406812/norma.htm (Anexo IV: `anexo_7260888_4.pdf`; Anexo VIII: `anexo_7260888_8.pdf`, en la misma carpeta). Muchas notas citan todavía la Resolución 482/2001, que ya no rige.
- Requisitos de webs que venden: https://tuwebfacil.com.ar/blog/que-tiene-que-tener-tu-web-por-ley/ (artículo de un proveedor, no una fuente oficial).
- Vercel: https://vercel.com/legal/terms
- Netlify: https://www.netlify.com/pricing/ y https://www.netlify.com/blog/introducing-netlify-free-plan/
- Cloudinary: https://cloudinary.com/documentation/billing_and_plans y https://cloudinary.com/documentation/image_delivery_options.md (entrega de PDF)
- Ingreso con Google dentro de otras apps: https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html
- Dominio: https://www.tiendanube.com/blog/como-registrar-dominio-com-ar-en-nic/
- Valores de mantenimiento: https://tarifario.info/desarrollo-web/
- Firebase Storage: https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024
- Instagram @petshopfamily322: solo los datos visibles en Google; el perfil pide iniciar sesión.
