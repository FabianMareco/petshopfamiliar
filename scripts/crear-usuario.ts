/** Crea el primer usuario del panel: npm run usuario:crear -- correo@ejemplo.com dueno "Nombre para mostrar" */
import { randomBytes } from "node:crypto";
import { autenticacion } from "@/lib/servidor/firebase";

async function main() {
  const [correo, rol = "dueno", nombre = "Administración"] = process.argv.slice(2);
  if (!correo?.includes("@") || !["dueno", "reparto"].includes(rol)) throw new Error('Uso: npm run usuario:crear -- correo@ejemplo.com dueno "Nombre"');
  const auth = autenticacion();
  // Solo contra el emulador se acepta una contraseña por variable, para las pruebas.
  const clave = (process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.CLAVE_LOCAL) || randomBytes(9).toString("base64url");
  const previo = await auth.getUserByEmail(correo).catch(() => null);
  const u = previo ?? (await auth.createUser({ email: correo, emailVerified: true, password: clave, displayName: nombre }));
  await auth.setCustomUserClaims(u.uid, { rol });
  console.log(previo ? `${correo} ya existía. Ahora tiene el rol ${rol}.` : `Usuario ${correo} creado con el rol ${rol}. Contraseña: ${clave}\nCambiala desde «Olvidé mi contraseña».`);
}
main().then(() => process.exit(0), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
