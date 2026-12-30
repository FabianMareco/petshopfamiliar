import "server-only";
import type { DocumentReference, Firestore, Query } from "firebase-admin/firestore";
import type { Coleccion, Colecciones } from "@/lib/dominio/tipos";
import type { Almacen, Consulta, Transaccion } from "./tipos";

export class AlmacenFirestore implements Almacen {
  constructor(
    private db: Firestore,
    private comercioId: string,
  ) {}

  private col(c: Coleccion) {
    return this.db.collection(`comercios/${this.comercioId}/${c}`);
  }
  private doc(c: Coleccion, id: string): DocumentReference {
    // Un id con barra apuntaría a otra colección.
    if (!id || id.includes("/") || id === "." || id === "..") throw new Error("Id inválido");
    return this.col(c).doc(id);
  }
  async leer<C extends Coleccion>(c: C, id: string) {
    const s = await this.doc(c, id).get();
    return s.exists ? (s.data() as Colecciones[C]) : null;
  }
  async listar<C extends Coleccion>(c: C, q: Consulta = {}) {
    let consulta: Query = this.col(c);
    for (const [campo, op, valor] of q.donde ?? []) consulta = consulta.where(campo, op, valor);
    if (q.orden) consulta = consulta.orderBy(q.orden[0], q.orden[1]);
    if (q.limite) consulta = consulta.limit(q.limite);
    return (await consulta.get()).docs.map((d) => d.data() as Colecciones[C]);
  }
  async guardar<C extends Coleccion>(c: C, id: string, datos: Colecciones[C]) {
    await this.doc(c, id).set(datos);
  }
  async actualizar<C extends Coleccion>(c: C, id: string, datos: Partial<Colecciones[C]>) {
    await this.doc(c, id).update(datos as Record<string, unknown>);
  }
  async borrar(c: Coleccion, id: string) {
    await this.doc(c, id).delete();
  }
  transaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T> {
    return this.db.runTransaction((t) =>
      fn({
        leer: async (c, id) => {
          const s = await t.get(this.doc(c, id));
          return s.exists ? (s.data() as Colecciones[typeof c]) : null;
        },
        guardar: (c, id, d) => void t.set(this.doc(c, id), d as Record<string, unknown>),
        actualizar: (c, id, d) => void t.update(this.doc(c, id), d as Record<string, unknown>),
        borrar: (c, id) => void t.delete(this.doc(c, id)),
      }),
    );
  }
}
