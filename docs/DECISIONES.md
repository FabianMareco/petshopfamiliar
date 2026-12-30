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
