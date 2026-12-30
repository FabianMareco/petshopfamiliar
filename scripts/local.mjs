/** npm run local: emuladores + datos + usuarios + sitio, en un solo paso. */
import { spawn, spawnSync } from "node:child_process";
import { CLAVE_LOCAL, ENTORNO_LOCAL, USUARIOS_LOCALES } from "./entorno-local.mjs";

const env = { ...process.env, ...ENTORNO_LOCAL, CLAVE_LOCAL };
const responde = (url) => fetch(url).then(() => true, () => false);
const listos = async () => (await responde("http://127.0.0.1:8080")) && (await responde("http://127.0.0.1:9099"));
const correr = (...args) => {
  const r = spawnSync("npx", ["tsx", "--conditions=react-server", ...args], { env, stdio: "inherit" });
  if (r.status) process.exit(r.status);
};
let emuladores;
if (!(await listos())) {
  emuladores = spawn("npx", ["firebase", "emulators:start", "--only", "auth,firestore", "--project", "demo-petshop", "--import", ".datos-locales/emulador", "--export-on-exit"], { stdio: ["ignore", "ignore", "inherit"], env });
  emuladores.on("exit", (c) => c && (console.error("Los emuladores no arrancaron. Hace falta Java 21 o más nuevo."), process.exit(1)));
  for (let i = 0; i < 90 && !(await listos()); i++) await new Promise((r) => setTimeout(r, 1000));
}
correr("scripts/cargar-datos.ts");
for (const u of USUARIOS_LOCALES) correr("scripts/crear-usuario.ts", ...u);
console.log(`\nPanel: http://localhost:3000/panel   ${USUARIOS_LOCALES[0][0]} / ${CLAVE_LOCAL}\n`);
if (process.argv.includes("--solo-datos")) process.exit(0);
const web = spawn("npx", ["next", "dev"], { env, stdio: "inherit" });
const cerrar = () => { web.kill("SIGINT"); emuladores?.kill("SIGINT"); };
process.on("SIGINT", cerrar);
web.on("exit", () => emuladores?.kill("SIGINT"));
