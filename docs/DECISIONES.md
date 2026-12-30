# Decisiones

## Fase 0: base y plan visual

- **Caché con etiquetas (`unstable_cache` + `updateTag`) y no `cacheComponents`.** La plantilla de Next 16.5 trae `cacheComponents` encendido. Acá conviene lo contrario: páginas públicas estáticas que se rehacen solo cuando el panel cambia algo. Gasta menos créditos y no depende de cómo soporte cada hosting el modelo nuevo.
- **`Almacen`: una interfaz con dos implementaciones, Firestore y memoria.** Los servicios (pedidos, precios, clientes) no saben cuál usan. Las mismas pruebas corren en memoria (menos de un segundo) y contra el emulador, y `/demo` puede usar el panel real sin conectarse a nada.
- **Sin claves ni emulador el sitio se ve, pero no toma pedidos:** en memoria se perderían. Ofrece WhatsApp.
- **`firebase-tools` 15 y no 16:** la 16 pide Java 25; la 15 anda con Java 21.
- **CSP sin nonce:** con páginas estáticas no se puede generar uno por visita.
- **Skill `/impeccable`:** ver «Pendiente de entorno» al final.

## Fase 1: sitio y catálogo

- **Los filtros se resuelven en el navegador y quedan en la URL.** Con 28 productos la lista entera viaja una vez y la página sigue siendo estática.
- **Buscador propio:** distancia de edición más equivalencias de sonido («wiskas», «chau», «pedigri»). Sin dependencias.
- **`ProductoPublico` se arma campo por campo.** `precioLeido`, `notaInterna` y las cantidades de stock no salen nunca.
- **Mataderos se cargó como «a cotizar» con nota propia:** el radio no está definido.
- **El crédito del pie enlaza solo si se define `NEXT_PUBLIC_URL_DESARROLLADOR`:** la dirección no figura en el plan.
- **«Precio sin impuestos nacionales» aparece cuando el contador diga qué IVA corresponde.** Calcularlo con un porcentaje supuesto sería informar algo falso.

## Fase 2: pedidos

- **Las reservas viven en `reservas/{productoId}`, con vencimiento por pedido.** Una transacción lee un solo documento por producto y descarta las vencidas en ese momento. Al subir el comprobante, la reserva deja de vencer.
- **Lo que no alcanza se puede encargar igual.** El pedido queda «para confirmar» y nunca se sobrevende: si la familia sigue sin stock, se aparta solo lo que hay.
- **La revisión también se salta con tarifa fija de zona,** no solo con envío sin cargo: el total ya está cerrado.
- **Un pedido vencido no recibe comprobantes.** Su mercadería pudo venderse. Se le pide que escriba y la familia lo reabre con un toque.
- **La sesión se decide por cómo entró la persona.** Firebase une en una misma cuenta el correo con contraseña y el de Google, así que mirar solo el rol dejaría entrar al panel con Google. Se comprueba `sign_in_provider`.
- **La ventana de Google se precarga al mostrar el botón:** Safari bloquea las que se abren tarde.
- **Las fotos se achican en el celular a 2000 px.** Netlify corta los envíos cerca de 4,5 MB, por debajo de los 5 MB del plan. Un PDF más pesado que eso recibe el pedido de mandar una captura.
- **El tipo de archivo sale del contenido** (primeros bytes) y se descarta lo que declare el navegador.
- **Lo que ve el cliente se arma en `pedidoPublico.ts`.** El historial interno guarda quién hizo cada cosa, y esos nombres no salen.
- **Arrepentimiento y baja no confirman si un pedido existe,** porque no piden cuenta.
- **Sin probar acá:** la ventana real de Google (este entorno bloquea `apis.google.com`) y las subidas a Cloudinary (no hay claves). La validación del ingreso sí se probó contra el emulador de Auth.

## Fase 3: panel, parte 1

- **Una sola puerta de escritura.** Todas las acciones del panel pasan por `ejecutarPanel`, que controla sesión, rol y datos antes de hacer nada. Cada acción declara quién puede usarla en `lib/panel/acciones.ts`; una prueba las recorre todas.
- **El rol reparto recibe un objeto propio,** armado campo a campo: sin costos, sin historial, sin correo del cliente. No elige el día y solo puede tocar las entregas de hoy o atrasadas.
- **La venta por kilo no está entre los ajustes.** Tiene su acción, y el formulario de Ajustes rechaza cualquier campo que no conozca. No hay otro camino para encenderla.
- **El aumento manda los precios que se vieron.** Si alguno cambió entre la vista previa y el toque en «Aplicar», no se aplica nada. Deshacer respeta lo que se haya corregido a mano después.
- **Un pedido cargado por la familia se puede aprobar sin archivo,** con una confirmación expresa: el comprobante suele llegar por WhatsApp. Uno de la página siempre necesita el archivo.
- **El límite de intentos cuenta solo los ingresos fallidos.** Si contara todos, una familia con varios celulares se bloquearía sola.
- **La limpieza corre al abrir «Hoy»:** archiva pedidos vencidos hace una semana y borra comprobantes de más de 90 días. El plan gratuito no necesita así una tarea programada.
- **Los usuarios nuevos reciben un enlace para elegir su contraseña.** Nadie más la conoce.
- **«Dejar así» en «Para completar».** Varios valores iniciales son una decisión válida (sin mínimo de compra, 24 horas para transferir) y la tarjeta tiene que poder vaciarse.

## Fase 4: clientes, compras, ferias y números

- **«Vuelven a comprar» deja afuera a quien compró hace menos de 60 días y todavía no volvió.** Contarlo como perdido bajaría el número cada vez que entra un cliente nuevo.
- **Un pedido sin costo cargado suma en ventas y no en ganancia,** y la pantalla lo avisa. Suponer un costo sería inventar.
- **Ventas y ganancia van en dos gráficos,** cada uno con su escala y una sola serie, más una tabla con los mismos datos.
- **Si llega una compra con un encargo, el encargo pasa solo a «llegó»** y ofrece el mensaje para avisar.
- **La lista «Para avisar hoy» se corta a los 14 días** de terminada la bolsa: después ya compró en otro lado y el mensaje molesta.
