import "server-only";
import type { PuertoUsuarios, CtxPanel } from "@/lib/panel/acciones";
import type { Rol } from "@/lib/dominio/tipos";
import { type Actor, ErrorDeNegocio, exigir } from "@/lib/servicios/contexto";
import { autenticacion, obtenerAlmacen } from "./firebase";

const usuarios: PuertoUsuarios = {
  async listar() {
    const { users } = await autenticacion().listUsers(1000);
    return users.flatMap((u) => {
      const rol = u.customClaims?.rol as Rol | undefined;
      return rol ? [{ uid: u.uid, nombre: u.displayName ?? "", correo: u.email ?? "", rol }] : [];
    });
  },
  async invitar({ correo, nombre, rol }) {
    const auth = autenticacion();
    const previo = await auth.getUserByEmail(correo).catch(() => null);
    // Un cliente que ya entra con Google no se convierte en usuario del panel sin que nadie lo note.
    exigir(!previo?.customClaims?.rol, "Ese correo ya tiene acceso.", "repetido");
    exigir(!previo, "Ese correo ya lo usa un cliente de la tienda. Usá otro para el panel.", "repetido");
    const u = await auth.createUser({ email: correo, displayName: nombre });
    await auth.setCustomUserClaims(u.uid, { rol });
    return { enlace: await auth.generatePasswordResetLink(correo) };
  },
  async quitar(uid) {
    const auth = autenticacion();
    const u = await auth.getUser(uid).catch(() => null);
    exigir(u?.customClaims?.rol, "Ese usuario ya no tiene acceso.", "no_existe");
    if (u.customClaims.rol === "dueno") {
      const duenos = (await usuarios.listar()).filter((x) => x.rol === "dueno");
      exigir(duenos.length > 1, "Tiene que quedar al menos una persona con acceso total.", "ultimo");
    }
    await auth.deleteUser(uid);
  },
};
export async function ctxPanel(actor: Actor | null): Promise<CtxPanel> {
  if (!actor) throw new ErrorDeNegocio("Tu sesión venció. Volvé a entrar.", "sin_sesion");
  return { almacen: await obtenerAlmacen(), ahora: new Date(), actor, usuarios };
}
