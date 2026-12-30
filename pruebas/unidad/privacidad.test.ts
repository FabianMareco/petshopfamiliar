import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const PRIVADO = "data/costos.privado.json";
const versionados = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter(Boolean);

describe("lo privado queda fuera de Git", () => {
  it("ni costos, ni .env, ni claves de servicio", () => {
    expect(versionados.filter((f) => /privado|(^|\/)\.env(?!\.example)|service-account|adminsdk/.test(f) && !f.endsWith(".test.ts"))).toEqual([]);
  });
  it.runIf(existsSync(PRIVADO))("ningún archivo versionado contiene un costo real", () => {
    const { costos } = JSON.parse(readFileSync(PRIVADO, "utf8")) as { costos: { costoBulto: number }[] };
    // Los redondos aparecen en cualquier lado: solo se buscan los que identifican a la planilla.
    const buscados = costos.map((c) => String(c.costoBulto)).filter((n) => !n.endsWith("00"));
    const conCosto = versionados
      .filter((f) => existsSync(f) && /\.(tsx?|m?js|json|md|css|ya?ml)$/.test(f) && f !== "package-lock.json")
      .filter((f) => { const t = readFileSync(f, "utf8"); return buscados.some((n) => new RegExp(`\\b${n}\\b`).test(t)); });
    expect(conCosto).toEqual([]);
  });
});
