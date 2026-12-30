# Pet Shop Family

Sitio, pedidos y panel de gestión de un pet shop familiar de Lomas del Mirador (La Matanza, Buenos Aires). El detalle completo está en `docs/PLAN-MAESTRO.md`: leelo antes de empezar cualquier fase.

## Cómo trabajamos

- Avanzá **fase por fase, de corrido**, sin esperar aprobación. Al cerrar cada una: verificaciones, commit y una entrada en `docs/DECISIONES.md`.
- Si falta una clave o una cuenta, seguí con el emulador de Firebase y datos locales. No crees cuentas ni publiques en producción.
- Respondé y escribí la interfaz en español rioplatense (voseo). Código, tipos y nombres de archivos: en español para el dominio (`pedido`, `producto`), en inglés para lo técnico.
- Lo marcado **[EDITABLE]** no está definido. Usá el valor inicial de la sección 14, dejalo editable desde el panel y listalo en «Para completar». No inventes datos del negocio.
- Antes de usar una API de Next.js, leé la documentación de la versión instalada. No supongas la de versiones anteriores.

## Stack

Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind CSS 4, Firebase (Firestore y Auth, plan Spark) con Admin SDK, Cloudinary para imágenes, Zod, Motion. Hosting: Netlify Free. Nada que exija tarjeta ni que solo funcione en una plataforma.

## Reglas que no se rompen

1. **Los costos y márgenes nunca salen al público.** Viven en la colección `costos`, separada de `productos`. Ninguna página, respuesta de API, HTML ni bundle del sitio público los contiene. El rol `reparto` tampoco los ve.
2. `data/costos.privado.json`, `.env*` y las claves de servicio están en `.gitignore` desde el primer commit. El repo puede ser público algún día.
3. Todo acceso a Firestore y Cloudinary es desde el servidor con Admin SDK. Las reglas de cliente niegan todo.
4. El precio, el envío y el estado del pago los decide el servidor. Lo que mande el navegador no se usa. Un pedido pasa a `pagado` solo cuando un `dueno` aprueba el comprobante.
5. **Venta por kilo:** arranca apagada en la web. Solo se enciende desde el panel, con la declaración y el número de autorización de SENASA, y lo valida el servidor (sección 3 del plan). El precio por kilo no viaja al sitio público mientras esté apagada.
6. No se recomiendan dosis, raciones ni tratamientos. La calculadora usa los gramos por día que ingresa el cliente.
7. No se nombra a los integrantes de la familia ni se publican fotos de menores. La web dice «somos una familia».
8. Montos: pesos enteros, formato `$ 63.000`. Zona horaria: `America/Argentina/Buenos_Aires`, explícita.
9. Los clientes entran con Google y ven solo lo suyo. Los comprobantes son privados. Una cuenta de Google nunca abre el panel.
10. Los cobros pasan por la interfaz `MedioDePago` y los datos cuelgan de `comercios/{comercioId}`.
11. Fotos: solo las propias de Pet Shop Family o con licencia. Nada bajado de Google ni de otros comercios.

## Diseño

- `/impeccable` es la base; `emil-design-eng`, solo para movimiento. No sumar una tercera skill de estilo.
- Tokens en `app/globals.css` con `@theme`. Ningún color ni tamaño suelto en los componentes.
- Se diseña primero a 380 px de ancho. Botones y campos del panel: 48 px de alto como mínimo.
- Contraste AA. El naranja nunca lleva texto blanco ni se usa como texto sobre fondo claro.
- Respetar `prefers-reduced-motion`.

## Antes de dar algo por terminado

`npm run lint && npm run typecheck && npm run test && npm run build`, y revisar la pantalla a 380 px y a 1440 px.

@AGENTS.md
