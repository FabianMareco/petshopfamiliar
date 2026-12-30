import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore } from "firebase-admin/firestore";
import { AlmacenFirestore } from "@/lib/almacen/firestore";
import { AlmacenMemoria } from "@/lib/almacen/memoria";
import type { Almacen } from "@/lib/almacen/tipos";
import { COMERCIO } from "@/lib/dominio/predeterminados";
import { sembrarSitio } from "@/lib/servicios/siembra";

const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, FIRESTORE_EMULATOR_HOST } = process.env;

/**
 * Sin claves ni emulador, el sitio se puede mirar con data/productos.json,
 * pero no toma pedidos: en memoria se perderían.
 */
export const hayBase = Boolean(FIRESTORE_EMULATOR_HOST || (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY));

function app(): App {
  const existente = getApps()[0];
  if (existente) return existente;
  if (FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId: FIREBASE_PROJECT_ID ?? "demo-petshop" });
  return initializeApp({
    credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const global_ = globalThis as unknown as { __almacen?: Promise<Almacen> };

export function obtenerAlmacen(): Promise<Almacen> {
  global_.__almacen ??= (async () => {
    if (hayBase) {
      // REST arranca bastante más rápido que gRPC en funciones que se duermen.
      const db = initializeFirestore(app(), FIRESTORE_EMULATOR_HOST ? {} : { preferRest: true });
      db.settings({ ignoreUndefinedProperties: true });
      return new AlmacenFirestore(db, process.env.COMERCIO_ID || COMERCIO);
    }
    const memoria = new AlmacenMemoria();
    await sembrarSitio(memoria);
    return memoria;
  })();
  return global_.__almacen;
}

export function autenticacion() {
  if (!hayBase) throw new Error("Falta configurar Firebase (ver .env.example)");
  return getAuth(app());
}
