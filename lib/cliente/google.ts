"use client";

const EMULADOR = process.env.NEXT_PUBLIC_EMULADOR_AUTH;
export const hayGoogle = Boolean(EMULADOR || process.env.NEXT_PUBLIC_FIREBASE_API_KEY);

/** Google no deja ingresar dentro del navegador propio de estas aplicaciones. */
export function esNavegadorEmbebido(ua: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|TikTok|BytedanceWebview|Snapchat|Pinterest\/|Line\/|; wv\)/i.test(ua);
}

async function preparar() {
  // Se carga recién en la pantalla de ingreso: el resto del sitio no paga el peso de Firebase.
  const [{ initializeApp }, auth] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  const app = initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "emulador",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "localhost",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-petshop",
  });
  const instancia = auth.initializeAuth(app, { persistence: auth.inMemoryPersistence, popupRedirectResolver: auth.browserPopupRedirectResolver });
  if (EMULADOR) auth.connectAuthEmulator(instancia, EMULADOR, { disableWarnings: true });
  const proveedor = new auth.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: "select_account" });
  return { auth, instancia, proveedor };
}
let preparado: ReturnType<typeof preparar> | null = null;
/** Se llama al mostrar el botón: si la ventana se abre tarde después del toque, Safari la bloquea. */
export function prepararGoogle() {
  preparado ??= preparar().catch((e) => {
    preparado = null;
    throw e;
  });
  return preparado;
}

export async function ingresarConGoogle(): Promise<void> {
  const { auth, instancia, proveedor } = await prepararGoogle();
  const { user } = await auth.signInWithPopup(instancia, proveedor);
  const r = await fetch("/api/sesion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await user.getIdToken() }) });
  // La sesión vive en una cookie que el navegador no puede leer; acá no queda nada.
  await auth.signOut(instancia);
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "No pudimos validar el ingreso.");
}
export function mensajeDeGoogle(e: unknown): string {
  const codigo = (e as { code?: string }).code ?? "";
  if (/popup-closed|cancelled-popup/.test(codigo)) return "Cerraste la ventana de Google antes de terminar.";
  if (/popup-blocked/.test(codigo)) return "El navegador bloqueó la ventana de Google. Permitila y probá de nuevo.";
  if (/network/.test(codigo)) return "No pudimos conectarnos con Google. Fijate si tenés internet.";
  return codigo ? "Google no pudo completar el ingreso. Probá de nuevo o pedí por WhatsApp." : (e as Error).message;
}
