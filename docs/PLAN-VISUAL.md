# Plan visual

De día, directo y con humor. La energía de MUEVETE (titular enorme con cápsulas, marquesina, bloques de color, nombre gigante en el pie) con el orden de Thalía (texto breve, en primera persona, WhatsApp siempre a mano).

## Tokens finales (`app/globals.css`)

| Token | Valor | Uso |
|---|---|---|
| `tinta` / `tinta-suave` | `#12183A` / `#232B57` | Texto, bloques oscuros |
| `azul` / `azul-hondo` / `azul-claro` | `#2F45C5` / `#2435A0` / `#E4E8FB` | Acción principal, hover, fondos suaves |
| `naranja` / `-medio` / `-hondo` / `-claro` | `#FF7A1A` / `#EC6A0F` / `#D95C05` / `#FFE3CC` | Bloques, siempre con texto `tinta`. Los intermedios son solo para el dibujo |
| `nube`, `blanco`, `linea`, `borde` | `#F5F6FA`, `#FFFFFF`, `#D9DCE9`, `#858BAB` | Fondos y contornos. `borde` da más de 3:1 en campos |
| `gris` / `niebla` | `#5A6080` / `#C3C9E6` | Texto secundario sobre claro / sobre `tinta` |
| `verde`, `rojo` (y sus claros) | `#17693A`, `#B3261E` | Solo estados |

Familjen Grotesk 700 para títulos **y precios**; Atkinson Hyperlegible Next para el resto. El cero de Atkinson va tachado y ensuciaba los montos.
Escala: chico 14, base 17, medio 20, grande 24, sección 32–60, titular 48–120 px. Radios: 8, 14, 24 y píldora. Curva única de entrada: `cubic-bezier(0.23, 1, 0.32, 1)`.

## La bolsa que se vacía

| Boceto | A favor | En contra |
|---|---|---|
| [A, silueta](bocetos/a-silueta.svg) | Muy simple | Parece un vaso: no dice «alimento» |
| **[B, con ventana](bocetos/b-ventana.svg)** | Se reconoce como bolsa aun a 20 px, tiene lugar para la marca y la ventana deja ver el nivel | Más trazos |
| [C, frasco](bocetos/c-frasco.svg) | El nivel se lee perfecto | No es lo que venden |

**Va la B.** Es la única que sirve igual como protagonista, foto de reemplazo con el nombre de la marca, avance del pedido e ícono del sitio. El nivel es un solo `translateY`.

## Inicio

```
380 px                         1440 px
┌──────────────────────┐       ┌────────────────────────────────────────────┐
│ Pet Shop Family  ○ ▢ ≡│       │ Pet Shop Family   Productos Envíos …    ○ ▢  │
│ ¿Queda poca          │       │ ¿Queda poca                     ┌───────┐  │
│ comida? (▭) Te       │       │ comida? (▭) Te la               │ bolsa │  │
│ la llevamos (▭)      │       │ llevamos (▭)                    │ llena │  │
│ bajada               │       │ bajada · [Ver] [WhatsApp]       └───┬───┘  │
│ [Ver productos]      │       ├─ marquesina naranja ────────────────┼──────┤
│ [Pedir por WhatsApp] │       │ ¿Para quién es?                     │ baja │
│      ┌bolsa┐         │       │ [Perro][Gato][Piedras]              │ con  │
├─ marquesina ─────────┤       ├─ tinta ─────────────────────────────┴──────┤
│ Perro / Gato / Piedras│       │ [bolsa casi vacía]  ¿Cuánto te dura?       │
├─ tinta: calculadora ─┤       ├─ nube: ¿No está tu marca?  [formulario] ───┤
├─ nube: encargo ──────┤       ├─ azul: zonas        [buscador de barrio] ──┤
├─ azul: zonas ────────┤       ├─ naranja: próxima feria ───────────────────┤
├─ naranja: feria ─────┤       ├─ nube: somos una familia ──────────────────┤
├─ familia ─ pie ──────┤       └─ tinta: pie con el nombre gigante ─────────┘
│ [Ver mi pedido  $ …] │  ← barra fija
└──────────────────────┘
```

## Panel

```
380 px                         1440 px
┌──────────────────────┐       ┌──────────┬─────────────────────────────────┐
│ Hoy            [+]   │       │ Hoy      │ Hoy                 [+ Pedido]  │
│ entregados · vuelven │       │ Pedidos  │ entregados · vuelven            │
│ Para confirmar    3 ›│       │ Reparto  │ para confirmar │ comprobantes   │
│ Comprobantes      1 ›│       │ Productos│ entregas       │ para avisar    │
│ Para completar  …    │       │ Clientes │ Para completar                  │
├──────────────────────┤       │ Compras  │                                 │
│Hoy Pedidos Rep. Prod.│       │ …        │                                 │
└──────────────────────┘       └──────────┴─────────────────────────────────┘
```

Todo lo que se toca mide 48 px o más. En el panel no hay animaciones de entrada.

## Crítica y correcciones

- Los precios en Atkinson, con el cero tachado, se leían como código: pasaron a Familjen.
- La calculadora oscura se fundía con el pie en la ficha: se separan con una línea.
- En escritorio la bolsa acompaña desde el titular hasta la calculadora. En celular queda debajo de los botones, para no tapar nada.
- Sin fotos propias, las cápsulas llevan dibujos propios. Se reemplazan desde Ajustes.
