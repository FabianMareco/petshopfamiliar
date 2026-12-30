import { describe, expect, it } from "vitest";
import productos from "@/data/productos.json";
import { buscar } from "@/lib/dominio/busqueda";
import { conAumento, costoPorUnidad, duracionDias, fechasDeConsumo, ganancia, redondearA, subtotalDe } from "@/lib/dominio/calculos";
import { calcularEnvio } from "@/lib/dominio/envio";
import { fechasDeFeria, proximaFeria } from "@/lib/dominio/ferias";
import { fechaLocal, lunesDe, pesos } from "@/lib/dominio/formato";
import { FERIAS_INICIALES, SITIO_INICIAL } from "@/lib/dominio/predeterminados";
import { enlaceWa, telefonoValido, telefonoWa } from "@/lib/dominio/whatsapp";

describe("precios y ganancia", () => {
  it("calcula pesos y porcentaje sobre el precio de venta", () => {
    expect(ganancia(40000, 30000)).toEqual({ pesos: 10000, fraccion: 0.25 });
    expect(ganancia(1000, 1200)?.pesos).toBe(-200);
  });
  it("sin precio o sin costo no inventa ganancia", () => {
    expect(ganancia(null, 100)).toBeNull();
    expect(ganancia(100, null)).toBeNull();
  });
  it("divide el bulto y redondea", () => {
    expect(costoPorUnidad(10000, 6)).toBe(1667);
    expect(redondearA(63249, 500)).toBe(63000);
    expect(redondearA(100, 500)).toBe(500);
    expect(conAumento(63000, 8, 500)).toBe(68000);
  });
  it("un precio faltante deja el subtotal sin cerrar", () => {
    expect(subtotalDe([{ precio: 100, cantidad: 2 }])).toBe(200);
    expect(subtotalDe([{ precio: 100, cantidad: 2 }, { precio: null, cantidad: 1 }])).toBeNull();
  });
  it("formatea en pesos enteros", () => expect(pesos(63000)).toBe("$\u00a063.000"));
});

describe("duración de la bolsa", () => {
  it("15 kg a 350 g por día: 42 días, avisa en el 37", () => {
    expect(duracionDias(15, 350)).toBe(42);
    expect(fechasDeConsumo("2026-12-01", 15, 350)).toEqual({ dias: 42, terminaEl: "2027-01-12", avisarEl: "2027-01-07" });
  });
  it("no pierde un día por la coma flotante ni divide por cero", () => {
    expect(duracionDias(1.1, 100)).toBe(11);
    expect(duracionDias(15, 0)).toBe(0);
  });
});

describe("envío", () => {
  const z = SITIO_INICIAL.zonas;
  it("sin cargo, sin importar tildes ni mayúsculas", () => expect(calcularEnvio(z, "envio", "ramos mejia")).toBe(0));
  it("fuera de zona y Mataderos quedan a cotizar", () => {
    expect(calcularEnvio(z, "envio", "Morón")).toBeNull();
    expect(calcularEnvio(z, "envio", "Mataderos")).toBeNull();
    expect(calcularEnvio(z, "envio", "")).toBeNull();
  });
  it("el retiro no lleva envío", () => expect(calcularEnvio(z, "retiro_local", "Morón")).toBe(0));
});

describe("buscador", () => {
  const lista = productos.productos;
  const ids = (q: string) => buscar(lista, q).map((p) => p.id);
  it.each([
    ["pedigri", "pedigree-adulto-21"],
    ["pedigre cachoro", "pedigree-cachorro-21"],
    ["cat chau", "cat-chow-15"],
    ["dog chaw", "dog-chow-20"],
    ["wiskas", "whiskas-10"],
    ["wiscas", "whiskas-10"],
    ["eucanuba", "eukanuba-rp-15"],
    ["old prins", "old-prince-15"],
    ["piedritas", "poopy-pets-15"],
    ["gatito", "raza-gatito-8"],
  ])("«%s» encuentra %s", (q, id) => expect(ids(q)).toContain(id));
  it("ordena mejor lo que se escribió bien", () => {
    expect(ids("pedigri").every((i) => i.startsWith("pedigree"))).toBe(true);
    expect(ids("cat chau")[0]).toBe("cat-chow-15");
  });
  it("lo que no existe no trae cualquier cosa", () => expect(ids("tortuga")).toEqual([]));
});

describe("fechas", () => {
  it("usa el día de Buenos Aires aunque el servidor esté en UTC", () => {
    expect(fechaLocal("2027-01-01T02:30:00Z")).toBe("2026-12-31");
    expect(lunesDe("2027-01-03")).toBe("2026-12-28");
  });
  it("la feria se repite los sábados y se puede suspender una fecha", () => {
    const f = { ...FERIAS_INICIALES[0], suspendidas: ["2027-01-02"] };
    expect(fechasDeFeria(f, "2026-12-30", 14).map((x) => [x.fecha, x.suspendida])).toEqual([["2027-01-02", true], ["2027-01-09", false]]);
    expect(proximaFeria([f], "2026-12-30")?.fecha).toBe("2027-01-09");
    expect(proximaFeria([f], "2027-01-10")?.fecha).toBe("2027-01-16");
  });
});

describe("WhatsApp", () => {
  it.each(["11 5139-8590", "+54 9 11 5139 8590", "011 15 5139 8590", "5491151398590", "1151398590"])("%s", (t) => {
    expect(telefonoWa(t)).toBe("5491151398590");
    expect(telefonoValido(t)).toBe(true);
  });
  it("rechaza números incompletos y escapa el mensaje", () => {
    expect(telefonoValido("5139")).toBe(false);
    expect(enlaceWa("1151398590", "a & b\nc")).toBe("https://wa.me/5491151398590?text=a%20%26%20b%0Ac");
  });
});
