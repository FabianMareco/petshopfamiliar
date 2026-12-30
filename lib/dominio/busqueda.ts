import { normalizar } from "./formato";

/** Distancia de edición con transposición («cta» → «cat» cuesta 1). */
export function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const igual = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + igual);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

const SINONIMOS: Record<string, string> = {
  perros: "perro",
  gatos: "gato",
  gatito: "gato cachorro",
  gatitos: "gato cachorro",
  cachorros: "cachorro",
  adultos: "adulto",
  piedritas: "piedras",
  piedrita: "piedras",
  piedra: "piedras",
  arena: "piedras",
  sanitarias: "piedras",
  sanitaria: "piedras",
};

/** Cómo suena en rioplatense: «wiskas» y «whiskas», «pedigri» y «pedigree», «chau» y «chow». */
function fonetica(palabra: string): string {
  return palabra
    .replace(/wh/g, "w")
    .replace(/ow\b/g, "au")
    .replace(/ee/g, "i")
    .replace(/y\b/g, "i")
    .replace(/ph/g, "f")
    .replace(/h/g, "")
    .replace(/c(?=[ei])/g, "s")
    .replace(/[ckq]+/g, "k")
    .replace(/[sz]+/g, "s")
    .replace(/v/g, "b")
    .replace(/(.)\1+/g, "$1");
}
function tolerancia(largo: number): number {
  return largo <= 3 ? 0 : largo <= 5 ? 1 : 2;
}
function puntajePalabra(buscada: string, texto: string): number {
  if (texto === buscada) return 10;
  if (buscada.length >= 2 && texto.startsWith(buscada)) return 8;
  const fb = fonetica(buscada);
  const ft = fonetica(texto);
  if (fb === ft) return 7;
  if (fb.length >= 3 && ft.startsWith(fb)) return 6;
  if (/^\d/.test(buscada)) return 0;
  const max = tolerancia(buscada.length);
  const d = Math.min(distancia(buscada, texto), distancia(fb, ft));
  return max > 0 && d <= max && d < texto.length / 2 ? 5 - d : 0;
}

export interface Buscable {
  nombre: string;
  marca: string | null;
  categoria: string;
  especie: string | null;
  etapa: string | null;
  contenidoKg: number;
}

/** Cada palabra buscada tiene que aparecer en algún lado. Orden: mejor coincidencia primero. */
export function buscar<T extends Buscable>(productos: T[], consulta: string): T[] {
  const palabras = normalizar(consulta)
    .split(" ")
    .flatMap((p) => (SINONIMOS[p] ?? p).split(" "))
    .filter((p) => p && !["de", "para", "kg", "kilos", "kilo", "alimento", "el", "la"].includes(p));
  if (palabras.length === 0) return productos;

  return productos
    .map((p) => {
      const textos = normalizar(
        [p.nombre, p.marca, p.categoria, p.especie, p.etapa, String(p.contenidoKg).replace(".", ",")]
          .filter(Boolean)
          .join(" "),
      ).split(" ");
      let total = 0;
      for (const palabra of palabras) {
        const mejor = Math.max(...textos.map((t) => puntajePalabra(palabra.replace(/kg$/, ""), t)));
        if (mejor === 0) return { p, total: 0 };
        total += mejor;
      }
      return { p, total };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total)
    .map((r) => r.p);
}
