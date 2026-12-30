/** Variables para trabajar contra los emuladores, sin ninguna cuenta. */
export const ENTORNO_LOCAL = {
  FIREBASE_PROJECT_ID: "demo-petshop",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  NEXT_PUBLIC_EMULADOR_AUTH: "http://127.0.0.1:9099",
  NEXT_PUBLIC_FIREBASE_API_KEY: "emulador",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "localhost",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-petshop",
};
export const USUARIOS_LOCALES = [
  ["familia@petshop.local", "dueno", "Administración"],
  ["reparto@petshop.local", "reparto", "Reparto"],
];
export const CLAVE_LOCAL = "bolsa-de-15-kilos";
