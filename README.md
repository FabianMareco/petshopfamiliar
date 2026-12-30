# Pet Shop Family

Sitio, pedidos y panel de gestión de un pet shop familiar de Lomas del Mirador. El plan está en [`docs/PLAN-MAESTRO.md`](docs/PLAN-MAESTRO.md) y lo que se decidió en cada fase, en [`docs/DECISIONES.md`](docs/DECISIONES.md).

## Correrlo en tu computadora

Hace falta Node 22 o más nuevo y Java 21 o más nuevo, para los emuladores de Firebase. No se necesita ninguna cuenta.

```bash
npm install
```

```bash
npm run local
```

Eso levanta los emuladores, carga los productos, crea dos usuarios y abre el sitio en `http://localhost:3000`.

| Pantalla | Dirección | Usuario local |
|---|---|---|
| Sitio | `/` | Cuenta de Google simulada |
| Panel, acceso total | `/panel` | `familia@petshop.local` |
| Panel, solo reparto | `/panel` | `reparto@petshop.local` |
| Demostración | `/demo` | Sin usuario, con datos inventados |

La contraseña local de los dos es `bolsa-de-15-kilos`. Solo existe en el emulador.

Los costos salen de `data/costos.privado.json`, que no está en el repo. Si falta, todo funciona igual y los costos se cargan desde el panel.

## Antes de publicar un cambio

```bash
npm run lint && npm run typecheck && npm run test && npm run build
```

Con `npm run local` abierto, las pruebas en el navegador se corren aparte:

```bash
npm run test:e2e
```

`pruebas/e2e/fuga.spec.ts` recorre todas las páginas públicas y su JavaScript, y falla si aparece un costo.

## Publicar por primera vez

1. **Firebase.** Creá el proyecto y copiá las claves siguiendo los pasos de `.env.example`, en un archivo `.env.local`.
2. **Cloudinary.** Creá la cuenta y agregá sus tres claves al mismo archivo.
3. **Cargá los datos.** Desde tu computadora, con `.env.local` completo:

   ```bash
   npm run datos:cargar
   ```

4. **Creá el primer usuario del panel.** Muestra una contraseña una sola vez:

   ```bash
   npm run usuario:crear -- correo@ejemplo.com dueno "Administración"
   ```

5. **Netlify.** Creá una cuenta solo para este proyecto y conectá el repo. `netlify.toml` ya tiene la configuración. Cargá las mismas variables de `.env.local` en Site configuration > Environment variables.
6. **Autorizá el dominio** en Firebase: Authentication > Configuración > Dominios autorizados.
7. **Mirá la vista previa** antes de pasar a producción: entrá con Google, hacé un pedido, subí un comprobante y aprobalo desde el panel. Son los tres pasos que en local usan servicios simulados.
8. **Revisen los precios** desde el panel antes de difundir la dirección.

Una vez por semana, guardá una copia de la base. Queda en `.datos-locales/copias` y tiene datos personales:

```bash
npm run copia
```

## Cuánto gasta en Netlify

El plan Free da 300 créditos por mes. Una publicación a producción gasta 15 y cada GB de tráfico, 20.

| Uso estimado por mes | Créditos |
|---|---|
| 4 publicaciones a producción | 60 |
| 3.000 visitas de unos 0,5 MB | 30 |
| **Total** | **90** |

La primera visita al inicio pesa 290 KB. Netlify también cuenta el uso de funciones, que acá es bajo porque las páginas públicas salen de caché; revisá el consumo real en el panel de Netlify después del primer mes. Las vistas previas de las ramas no gastan créditos de publicación.

## Cómo está armado

- `app/(publico)`: el sitio. `app/panel`: el panel. `app/demo`: el mismo panel, en el navegador y con datos inventados.
- `lib/dominio`: reglas puras. `lib/servicios`: casos de uso, sobre una base intercambiable (`lib/almacen`).
- `lib/panel`: qué puede ver y hacer cada rol. `lib/servidor`: lo único que toca Firebase y Cloudinary.
- `lib/pagos`: la interfaz `MedioDePago`. Para sumar Mercado Pago se agrega un medio ahí.
