import type { Coleccion, Colecciones } from "@/lib/dominio/tipos";

export type Condicion = [campo: string, op: "==" | "in" | ">=" | "<=", valor: unknown];
export interface Consulta {
  /** Un solo campo por consulta: así Firestore no pide índices compuestos. */
  donde?: Condicion[];
  orden?: [campo: string, sentido: "asc" | "desc"];
  limite?: number;
}

/** Como en Firestore: dentro de una transacción, primero se lee todo y después se escribe. */
export interface Transaccion {
  leer<C extends Coleccion>(coleccion: C, id: string): Promise<Colecciones[C] | null>;
  guardar<C extends Coleccion>(coleccion: C, id: string, datos: Colecciones[C]): void;
  /** Reemplaza los campos de primer nivel que recibe. */
  actualizar<C extends Coleccion>(coleccion: C, id: string, datos: Partial<Colecciones[C]>): void;
  borrar(coleccion: Coleccion, id: string): void;
}

export interface Almacen {
  leer<C extends Coleccion>(coleccion: C, id: string): Promise<Colecciones[C] | null>;
  listar<C extends Coleccion>(coleccion: C, consulta?: Consulta): Promise<Colecciones[C][]>;
  guardar<C extends Coleccion>(coleccion: C, id: string, datos: Colecciones[C]): Promise<void>;
  actualizar<C extends Coleccion>(coleccion: C, id: string, datos: Partial<Colecciones[C]>): Promise<void>;
  borrar(coleccion: Coleccion, id: string): Promise<void>;
  transaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T>;
}
