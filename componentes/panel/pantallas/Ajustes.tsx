"use client";
import { useState, type ReactNode } from "react";
import { BotonCopiar } from "@/componentes/ui/BotonCopiar";
import { AreaTexto, Campo, Casilla, leerDecimal, leerMonto } from "@/componentes/ui/Campo";
import { fechaHora } from "@/lib/dominio/formato";
import { TEXTOS_PIEZAS, TEXTOS_SITIO, TEXTOS_WHATSAPP } from "@/lib/dominio/predeterminados";
import type { Rol, Sitio, Zona } from "@/lib/dominio/tipos";
import { telefonoLegible } from "@/lib/dominio/whatsapp";
import type { EntradaDe } from "@/lib/panel/acciones";
import type { DatosDe } from "@/lib/panel/vistas";
import { AvisoKilo } from "../AvisoKilo";
import { Cabeza, Falla, Grupo, useAccion } from "../contexto";
import { SubirFoto } from "../SubirFoto";
import { Opciones } from "./NuevoPedido";

type Cambios = EntradaDe<"guardarAjustes">;
const vacio = (v: string) => v.trim() || null;

/** Cada bloque se guarda por separado: en el celular nadie quiere perder diez campos por uno mal. */
function Bloque({ id, titulo, bajada, armar, children }: { id: string; titulo: string; bajada?: ReactNode; armar: () => Cambios; children: (campos: Record<string, string>) => ReactNode }) {
  const { hacer, enviando, error, campos } = useAccion();
  return (
    <Grupo id={id} titulo={titulo} bajada={bajada}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); hacer("guardarAjustes", armar(), "Guardado"); }}>
        <div className="space-y-5">{children(campos)}</div>
        <div className="mt-5 space-y-3"><Falla error={error} /><button className="boton boton-azul" disabled={enviando}>{enviando ? "Guardando…" : "Guardar"}</button></div>
      </form>
    </Grupo>
  );
}
function useTextos<T extends Record<string, string>>(inicial: T) {
  const [f, setF] = useState(inicial);
  return { f, de: (k: keyof T) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) }) };
}

function Negocio({ s }: { s: Sitio }) {
  const { f, de } = useTextos({ whatsapp: telefonoLegible(s.whatsapp), instagram: s.instagram });
  const [horarios, setHorarios] = useState(s.horarios);
  const [logo, setLogo] = useState(s.logo);
  const cambiar = (i: number, x: Partial<(typeof horarios)[number]>) => setHorarios(horarios.map((h, n) => (n === i ? { ...h, ...x } : h)));
  return (
    <Bloque id="negocio" titulo="Negocio" armar={() => ({ ...f, horarios, logo })}>
      {(c) => (
        <>
          <SubirFoto etiqueta="Logo" valor={logo} cambiar={setLogo} ayuda="Sin logo se ve el nombre escrito." />
          <div className="grid gap-5 sm:grid-cols-2"><Campo etiqueta="WhatsApp" type="tel" {...de("whatsapp")} error={c.whatsapp} /><Campo etiqueta="Instagram" {...de("instagram")} error={c.instagram} /></div>
          <fieldset>
            <legend className="mb-2 font-bold">Horarios</legend>
            <div className="space-y-3">
              {horarios.map((h, i) => (
                <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_8rem_8rem_auto]">
                  <input aria-label="Días" className="campo col-span-2 sm:col-span-1" value={h.dias} onChange={(e) => cambiar(i, { dias: e.target.value })} />
                  <input aria-label={`${h.dias}, desde`} type="time" className="campo" value={h.desde} onChange={(e) => cambiar(i, { desde: e.target.value })} />
                  <input aria-label={`${h.dias}, hasta`} type="time" className="campo" value={h.hasta} onChange={(e) => cambiar(i, { hasta: e.target.value })} />
                  {horarios.length > 1 && <button type="button" className="enlace min-h-12 text-left" onClick={() => setHorarios(horarios.filter((_, n) => n !== i))}>Quitar</button>}
                </div>
              ))}
            </div>
            {horarios.length < 7 && <button type="button" className="enlace min-h-12" onClick={() => setHorarios([...horarios, { dias: "", desde: "09:00", hasta: "13:00" }])}>Agregar otro horario</button>}
          </fieldset>
        </>
      )}
    </Bloque>
  );
}
function Fotos({ s }: { s: Sitio }) {
  const [f, setF] = useState({ fotoPortada1: s.fotoPortada1, fotoPortada2: s.fotoPortada2, fotoNosotros: s.fotoNosotros });
  return (
    <Bloque id="fotos" titulo="Fotos" bajada="Solo fotos de ustedes. Que no salgan chicos." armar={() => f}>
      {() => (
        <>
          <SubirFoto etiqueta="Portada, primera" valor={f.fotoPortada1} cambiar={(v) => setF({ ...f, fotoPortada1: v })} ayuda="Una mascota comiendo queda bien. Va recortada, bien apaisada." />
          <SubirFoto etiqueta="Portada, segunda" valor={f.fotoPortada2} cambiar={(v) => setF({ ...f, fotoPortada2: v })} ayuda="Una entrega o la bolsa en la puerta." />
          <SubirFoto etiqueta="«Somos una familia»" valor={f.fotoNosotros} cambiar={(v) => setF({ ...f, fotoNosotros: v })} />
        </>
      )}
    </Bloque>
  );
}
function Fiscales({ s }: { s: Sitio }) {
  const { f, de } = useTextos({ razonSocial: s.razonSocial ?? "", cuit: s.cuit ?? "", direccion: s.direccion ?? "", correo: s.correo ?? "", dataFiscalUrl: s.dataFiscalUrl ?? "", iva: s.iva === null ? "" : String(s.iva).replace(".", ",") });
  return (
    <Bloque id="fiscales" titulo="Datos del vendedor" bajada="La página los necesita para vender en regla. Se ven antes de confirmar un pedido. Vacíos, no aparecen." armar={() => ({ razonSocial: vacio(f.razonSocial), cuit: vacio(f.cuit), direccion: vacio(f.direccion), correo: vacio(f.correo), dataFiscalUrl: vacio(f.dataFiscalUrl), iva: leerDecimal(f.iva) })}>
      {(c) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Nombre o razón social" {...de("razonSocial")} error={c.razonSocial} />
          <Campo etiqueta="CUIT" inputMode="numeric" {...de("cuit")} error={c.cuit} />
          <Campo etiqueta="Domicilio" {...de("direccion")} error={c.direccion} />
          <Campo etiqueta="Correo" type="email" {...de("correo")} error={c.correo} />
          <Campo etiqueta="Enlace de Data Fiscal" type="url" {...de("dataFiscalUrl")} error={c.dataFiscalUrl} ayuda="El que da ARCA para poner en la página." />
          <Campo etiqueta="IVA incluido en los precios (%)" inputMode="decimal" {...de("iva")} error={c.iva} ayuda="Preguntale al contador. Con este dato aparece «Precio sin impuestos nacionales»." />
        </div>
      )}
    </Bloque>
  );
}
function Cobros({ s }: { s: Sitio }) {
  const t = s.mediosPago.transferencia;
  const { f, de } = useTextos({ alias: t.alias ?? "", titular: t.titular ?? "", plazo: String(t.plazoHoras) });
  const [efectivo, setEfectivo] = useState(s.mediosPago.efectivo);
  return (
    <Bloque id="cobros" titulo="Cobros" bajada="Sin alias y titular, la página dice «Te pasamos los datos para transferir por WhatsApp»." armar={() => ({ mediosPago: { transferencia: { alias: vacio(f.alias), titular: vacio(f.titular), plazoHoras: leerMonto(f.plazo) ?? 24 }, efectivo } })}>
      {(c) => (
        <>
          <div className="grid gap-5 sm:grid-cols-3">
            <Campo etiqueta="Alias" autoCapitalize="none" {...de("alias")} error={c["mediosPago.transferencia.alias"]} />
            <Campo etiqueta="Titular de la cuenta" {...de("titular")} error={c["mediosPago.transferencia.titular"]} />
            <Campo etiqueta="Horas para transferir" inputMode="numeric" {...de("plazo")} error={c["mediosPago.transferencia.plazoHoras"]} />
          </div>
          <Casilla checked={efectivo} onChange={(e) => setEfectivo(e.target.checked)}>Aceptar efectivo al recibir</Casilla>
        </>
      )}
    </Bloque>
  );
}
function PedidosYEnvios({ s }: { s: Sitio }) {
  const { f, de } = useTextos({ minimo: s.minimoCompra === null ? "" : String(s.minimoCompra), reparto: s.diasReparto ?? "", franjas: s.franjas.join("\n"), redondeo: String(s.redondeo), ganancia: s.gananciaMinima === null ? "" : String(s.gananciaMinima) });
  const [retiro, setRetiro] = useState(s.retiro);
  return (
    <Bloque id="pedidos" titulo="Pedidos y precios" armar={() => ({ minimoCompra: leerMonto(f.minimo) || null, diasReparto: vacio(f.reparto), franjas: f.franjas.split("\n").map((x) => x.trim()).filter(Boolean), redondeo: leerMonto(f.redondeo) || 500, gananciaMinima: leerDecimal(f.ganancia), retiro })}>
      {(c) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo etiqueta="Mínimo de compra" opcional inputMode="numeric" {...de("minimo")} ayuda="Vacío: sin mínimo." />
            <Campo etiqueta="Días y horarios de reparto" opcional {...de("reparto")} ayuda="Vacío: «Coordinamos día y horario por WhatsApp»." />
            <Campo etiqueta="Redondear los aumentos a" inputMode="numeric" {...de("redondeo")} error={c.redondeo} />
            <Campo etiqueta="Avisar si la ganancia baja de (%)" opcional inputMode="decimal" {...de("ganancia")} error={c.gananciaMinima} />
          </div>
          <AreaTexto etiqueta="Horarios que puede elegir el cliente" ayuda="Uno por renglón." rows={3} {...de("franjas")} error={c.franjas} />
          <div><Casilla checked={retiro.local} onChange={(e) => setRetiro({ ...retiro, local: e.target.checked })}>Se puede retirar en el local</Casilla><Casilla checked={retiro.feria} onChange={(e) => setRetiro({ ...retiro, feria: e.target.checked })}>Se puede retirar en la feria</Casilla></div>
        </>
      )}
    </Bloque>
  );
}
function Zonas({ s }: { s: Sitio }) {
  const [zonas, setZonas] = useState<Zona[]>(s.zonas);
  const cambiar = (id: string, x: Partial<Zona>) => setZonas(zonas.map((z) => (z.id === id ? { ...z, ...x } : z)));
  return (
    <Bloque id="zonas" titulo="Zonas de envío" bajada="Los barrios que no están acá se cotizan por WhatsApp." armar={() => ({ zonas: zonas.map((z) => ({ ...z, tarifa: z.modo === "tarifa" ? z.tarifa : null, nota: z.nota?.trim() || null })) })}>
      {(c) => (
        <>
          <ul className="divide-y divide-linea border-y border-linea">
            {zonas.map((z, i) => (
              <li key={z.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_11rem_8rem_auto]">
                <input aria-label="Barrio" className="campo" value={z.barrio} onChange={(e) => cambiar(z.id, { barrio: e.target.value })} />
                <select aria-label={`Envío a ${z.barrio}`} className="campo" value={z.modo} onChange={(e) => cambiar(z.id, { modo: e.target.value as Zona["modo"] })}><option value="sin_cargo">Sin cargo</option><option value="tarifa">Precio fijo</option><option value="cotizar">A cotizar</option></select>
                {z.modo === "tarifa" ? <input aria-label={`Precio del envío a ${z.barrio}`} inputMode="numeric" placeholder="Precio" className="campo" aria-invalid={c[`zonas.${i}.tarifa`] ? true : undefined} value={z.tarifa ?? ""} onChange={(e) => cambiar(z.id, { tarifa: leerMonto(e.target.value) })} /> : <span className="hidden sm:block" />}
                <button type="button" className="enlace min-h-12 text-left" aria-label={`Quitar ${z.barrio}`} onClick={() => setZonas(zonas.filter((x) => x.id !== z.id))}>Quitar</button>
                {z.modo === "cotizar" && <input aria-label={`Aclaración para ${z.barrio}`} placeholder="Aclaración que ve el cliente" className="campo sm:col-span-4" value={z.nota ?? ""} onChange={(e) => cambiar(z.id, { nota: e.target.value })} />}
              </li>
            ))}
          </ul>
          <button type="button" className="boton boton-suave" onClick={() => setZonas([...zonas, { id: `zona-${crypto.randomUUID().slice(0, 8)}`, barrio: "", modo: "sin_cargo", tarifa: null, nota: null }])}>Agregar un barrio</button>
        </>
      )}
    </Bloque>
  );
}
const NOMBRE_TEXTO: Record<keyof typeof TEXTOS_SITIO, string> = { bajada: "Debajo del título", nosotros: "«Somos una familia»", avisoPrecios: "Aviso sobre los precios", reparto: "Reparto", envioLejos: "Envío a otros barrios", feriasDomingo: "Ferias de los domingos" };
const NOMBRE_WA: Record<keyof typeof TEXTOS_WHATSAPP, string> = { confirmado: "Pedido confirmado", confirmadoManual: "Pedido confirmado, cargado por ustedes", rechazado: "Comprobante rechazado", pagado: "Pago aprobado", en_reparto: "En camino", entregado: "Entregado", recompra: "Se termina la bolsa" };
const NOMBRE_PIEZA: Record<keyof typeof TEXTOS_PIEZAS, string> = { oferta: "Oferta", feria: "Feria", llego: "Llegó mercadería", encargo: "Lo conseguimos por pedido", horarios: "Horarios", envio: "Envío sin cargo" };
function Textos({ campo, valores, base, nombres, id, titulo, bajada }: { campo: "textos" | "textosWhatsapp" | "textosPiezas"; valores: Record<string, string>; base: Record<string, string>; nombres: Record<string, string>; id: string; titulo: string; bajada: string }) {
  const [f, setF] = useState<Record<string, string>>(Object.fromEntries(Object.keys(base).map((k) => [k, valores[k] || base[k]])));
  // Lo que quedó igual al original no se guarda: así, si el original mejora, se actualiza solo.
  const armar = () => ({ [campo]: Object.fromEntries(Object.entries(f).filter(([k, v]) => v.trim() && v.trim() !== base[k])) }) as Cambios;
  return (
    <Bloque id={id} titulo={titulo} bajada={bajada} armar={armar}>
      {() => Object.keys(base).map((k) => <AreaTexto key={k} etiqueta={nombres[k]} rows={base[k].length > 90 ? 4 : 2} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
    </Bloque>
  );
}
function Kilo({ d }: { d: DatosDe<"ajustes"> }) {
  const { hacer, enviando, error, campos } = useAccion();
  const a = d.fraccionado.autorizacion;
  const [declara, setDeclara] = useState(false);
  const { f, de } = useTextos({ numero: a?.numero ?? "", fecha: a?.fecha ?? "" });
  if (d.fraccionado.habilitado) {
    return (
      <Grupo id="kilo" titulo="Venta por kilo" bajada="Se ve en la página como otra presentación de cada producto con precio por kilo.">
        <p>Autorización {a?.numero}, del {a?.fecha.split("-").reverse().join("/")}. La cargó {a?.declaradoPor.replace(/ \([^)]*\)$/, "")}, {a && fechaHora(a.declaradoEl)}.</p>
        <Falla error={error} />
        <button type="button" className="boton boton-rojo mt-4" disabled={enviando} onClick={() => hacer("apagarKilo", {}, "La página muestra solo bolsas cerradas")}>Apagar la venta por kilo</button>
      </Grupo>
    );
  }
  return (
    <div id="kilo" className="scroll-mt-24 border-t border-linea py-7">
      <AvisoKilo conBoton={false} />
      <form noValidate className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); hacer("encenderKilo", { declara: declara as true, ...f }, "La venta por kilo ya se ve en la página"); }}>
        <h3 className="text-medio">Mostrar venta por kilo</h3>
        <Casilla checked={declara} onChange={(e) => setDeclara(e.target.checked)} error={campos.declara}>Tenemos la autorización de SENASA</Casilla>
        <div className="grid gap-5 sm:grid-cols-2"><Campo etiqueta="Número de la autorización" {...de("numero")} error={campos.numero} /><Campo etiqueta="Fecha" type="date" {...de("fecha")} error={campos.fecha} /></div>
        {Object.keys(campos).length === 0 && <Falla error={error} />}
        <button className="boton boton-azul" disabled={enviando}>Encender</button>
      </form>
    </div>
  );
}
function Usuarios({ d }: { d: DatosDe<"ajustes"> }) {
  const { hacer, enviando, error, campos } = useAccion();
  const { f, de } = useTextos({ correo: "", nombre: "" });
  const [rol, setRol] = useState<Rol>("reparto");
  const [enlace, setEnlace] = useState("");
  const [sacar, setSacar] = useState("");
  return (
    <Grupo id="usuarios" titulo="Usuarios" bajada="Quien hace reparto ve solo las entregas del día, sin costos ni ganancias.">
      {d.usuarios === null ? <p>No pudimos leer los usuarios. Probá más tarde.</p> : (
        <ul className="divide-y divide-linea border-y border-linea">
          {d.usuarios.map((u) => (
            <li key={u.uid} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span><strong>{u.nombre || u.correo}</strong> <span className="text-gris">{u.correo}, {u.rol === "dueno" ? "acceso total" : "reparto"}</span></span>
              {u.uid !== d.yo && (sacar === u.uid ? <button type="button" className="boton boton-rojo" disabled={enviando} onClick={() => hacer("quitarUsuario", { uid: u.uid }, "Ya no tiene acceso")}>Sí, sacar</button> : <button type="button" className="enlace min-h-12" onClick={() => setSacar(u.uid)}>Sacar</button>)}
            </li>
          ))}
        </ul>
      )}
      <form noValidate className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); hacer("invitarUsuario", { ...f, rol }, (r) => setEnlace(r.enlace)); }}>
        <h3 className="text-medio">Sumar a alguien</h3>
        <div className="grid gap-5 sm:grid-cols-2"><Campo etiqueta="Nombre" {...de("nombre")} error={campos.nombre} /><Campo etiqueta="Correo" type="email" autoCapitalize="none" {...de("correo")} error={campos.correo} /></div>
        <Opciones titulo="¿Qué puede ver?" nombre="rol" valor={rol} cambiar={setRol} opciones={[["reparto", "Solo el reparto"], ["dueno", "Todo"]]} />
        {Object.keys(campos).length === 0 && <Falla error={error} />}
        <button className="boton boton-azul" disabled={enviando}>Crear usuario</button>
        {enlace && <div role="status" className="rounded-medio bg-verde-claro p-4"><p className="mb-3">Listo. Pasale este enlace para que elija su contraseña. Sirve una sola vez.</p><BotonCopiar texto={enlace}>Copiar enlace</BotonCopiar></div>}
      </form>
    </Grupo>
  );
}
export function Ajustes({ datos: d }: { datos: DatosDe<"ajustes"> }) {
  const s = d.sitio;
  const secciones = [["negocio", "Negocio"], ["fotos", "Fotos"], ["fiscales", "Datos del vendedor"], ["cobros", "Cobros"], ["pedidos", "Pedidos y precios"], ["zonas", "Zonas"], ["kilo", "Venta por kilo"], ["textos", "Textos"], ["whatsapp", "Mensajes"], ["usuarios", "Usuarios"]];
  return (
    <>
      <Cabeza titulo="Ajustes" />
      <nav aria-label="Secciones de ajustes" className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 py-1 lg:mx-0 lg:flex-wrap lg:px-1">{secciones.map(([id, n]) => <a key={id} href={`#${id}`} className="chip min-h-12">{n}</a>)}</nav>
      <Negocio s={s} /><Fotos s={s} /><Fiscales s={s} /><Cobros s={s} /><PedidosYEnvios s={s} /><Zonas s={s} />
      <Kilo key={String(d.fraccionado.habilitado)} d={d} />
      <Textos id="textos" titulo="Textos de la página" bajada="Si borrás uno, vuelve el original." campo="textos" valores={s.textos} base={TEXTOS_SITIO} nombres={NOMBRE_TEXTO} />
      <Textos id="whatsapp" titulo="Mensajes de WhatsApp" bajada="Lo que está entre llaves se completa solo." campo="textosWhatsapp" valores={s.textosWhatsapp} base={TEXTOS_WHATSAPP} nombres={NOMBRE_WA} />
      <Textos id="piezas" titulo="Textos para Instagram" bajada="Es la sugerencia que acompaña cada historia o publicación." campo="textosPiezas" valores={s.textosPiezas} base={TEXTOS_PIEZAS} nombres={NOMBRE_PIEZA} />
      <Usuarios d={d} />
    </>
  );
}
