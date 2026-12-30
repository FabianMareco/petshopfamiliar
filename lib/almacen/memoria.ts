import type { Coleccion, Colecciones } from "@/lib/dominio/tipos";
import type { Almacen, Condicion, Transaccion } from "./tipos";

type Datos = Map<string, Map<string, unknown>>;
const copia = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function valorDe(doc: unknown, campo: string): unknown {
  return campo.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], doc);
}
function cumple(doc: unknown, [campo, op, valor]: Condicion): boolean {
  const v = valorDe(doc, campo);
  if (op === "==") return v === valor;
  if (op === "in") return (valor as unknown[]).includes(v);
  if (v === null || v === undefined) return false;
  return op === ">=" ? (v as string) >= (valor as string) : (v as string) <= (valor as string);
}

/** Mismo contrato que Firestore. Lo usan las pruebas, /demo y el sitio cuando no hay base configurada. */
export class AlmacenMemoria implements Almacen {
  private datos: Datos = new Map();
  private cola: Promise<unknown> = Promise.resolve();

  private col(c: Coleccion) {
    let m = this.datos.get(c);
    if (!m) this.datos.set(c, (m = new Map()));
    return m;
  }
  async leer<C extends Coleccion>(c: C, id: string) {
    const d = this.col(c).get(id);
    return d === undefined ? null : copia(d as Colecciones[C]);
  }
  async listar<C extends Coleccion>(c: C, q: { donde?: Condicion[]; orden?: [string, "asc" | "desc"]; limite?: number } = {}) {
    let r = [...this.col(c).values()].filter((d) => (q.donde ?? []).every((k) => cumple(d, k)));
    if (q.orden) {
      const [campo, sentido] = q.orden;
      const s = sentido === "asc" ? 1 : -1;
      r = r.sort((a, b) => {
        const x = valorDe(a, campo) as string;
        const y = valorDe(b, campo) as string;
        return x < y ? -s : x > y ? s : 0;
      });
    }
    return copia(r.slice(0, q.limite ?? r.length)) as Colecciones[C][];
  }
  async guardar<C extends Coleccion>(c: C, id: string, datos: Colecciones[C]) {
    this.col(c).set(id, copia(datos));
  }
  async actualizar<C extends Coleccion>(c: C, id: string, datos: Partial<Colecciones[C]>) {
    const previo = this.col(c).get(id);
    if (previo === undefined) throw new Error(`No existe ${c}/${id}`);
    this.col(c).set(id, { ...(previo as object), ...copia(datos) });
  }
  async borrar(c: Coleccion, id: string) {
    this.col(c).delete(id);
  }
  transaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T> {
    const turno = this.cola.then(async () => {
      const escrituras: (() => Promise<void>)[] = [];
      const tx: Transaccion = {
        leer: (c, id) => {
          if (escrituras.length) throw new Error("En una transacción se lee antes de escribir");
          return this.leer(c, id);
        },
        guardar: (c, id, d) => void escrituras.push(() => this.guardar(c, id, copia(d))),
        actualizar: (c, id, d) => void escrituras.push(() => this.actualizar(c, id, copia(d))),
        borrar: (c, id) => void escrituras.push(() => this.borrar(c, id)),
      };
      const r = await fn(tx);
      for (const e of escrituras) await e();
      return r;
    });
    this.cola = turno.catch(() => undefined);
    return turno;
  }
}
