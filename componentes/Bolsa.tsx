import { useId } from "react";

const TONOS = {
  azul: { bolsa: "fill-azul", costura: "fill-azul-hondo", texto: "fill-blanco" },
  naranja: { bolsa: "fill-naranja", costura: "fill-naranja-hondo", texto: "fill-tinta" },
  tinta: { bolsa: "fill-tinta", costura: "fill-tinta-suave", texto: "fill-blanco" },
  gris: { bolsa: "fill-niebla", costura: "fill-borde", texto: "fill-tinta" },
};
export type TonoBolsa = keyof typeof TONOS;

const GRANO = {
  piedras: ["stroke-borde", "stroke-niebla", "stroke-gris"],
  oscuro: ["stroke-tinta-suave", "stroke-tinta", "stroke-gris"],
  naranja: ["stroke-naranja", "stroke-naranja-hondo", "stroke-naranja-medio"],
};
const ALTO = 156;
/**
 * Posiciones fijas: un sorteo daría un dibujo distinto en el servidor y en el navegador.
 * Cada grano es un trazo corto de punta redonda y van todos en tres líneas, una por tono:
 * con un elemento por grano, el catálogo pesaba 2 MB y trababa el celular.
 */
const GRANOS = [0, 1, 2].map((tono) =>
  Array.from({ length: 17 * 13 }, (_, i) => {
    const fila = Math.floor(i / 13);
    const col = i % 13;
    const s = Math.sin(i * 12.9898) * 43758.5453;
    const azar = s - Math.floor(s);
    const t = Math.sin(i * 78.233 + 3) * 12543.123;
    const otro = t - Math.floor(t);
    if (Math.floor(otro * 3) !== tono) return "";
    const giro = azar * Math.PI;
    return `M${Math.round(28 + col * 14.5 + (fila % 2) * 7 + azar * 5)} ${Math.round(6 + fila * 10 + otro * 6)}l${Math.round(Math.cos(giro) * 5)} ${Math.round(Math.sin(giro) * 5)}`;
  }).join(""),
);

function renglones(texto: string): string[] {
  const p = texto.split(" ");
  if (texto.length <= 9 || p.length === 1) return [texto];
  const medio = Math.ceil(p.length / 2);
  return [p.slice(0, medio).join(" "), p.slice(medio).join(" ")];
}

/**
 * La bolsa que se vacía. `nivel` va de 0 a 1. Todo lo que cambia es un `transform`,
 * así que se puede mover con el scroll sin recalcular la página.
 */
export function Bolsa({
  nivel = 1,
  etiqueta = "",
  tono = "azul",
  contenido = "alimento",
  className,
  titulo,
}: {
  nivel?: number;
  etiqueta?: string;
  tono?: TonoBolsa;
  contenido?: "alimento" | "piedras";
  className?: string;
  titulo?: string;
}) {
  const id = useId();
  const t = TONOS[tono];
  const n = Math.min(1, Math.max(0, nivel));
  const lineas = renglones(etiqueta);
  const cuerpo = Math.min(30, 200 / Math.max(6, ...lineas.map((l) => l.length)) / 0.56);
  const grano = contenido === "piedras" ? GRANO.piedras : tono === "naranja" ? GRANO.oscuro : GRANO.naranja;
  return (
    <svg viewBox="0 0 240 320" className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <defs>
        <clipPath id={`${id}v`}>
          <path d="M44 128q76-10 152 0 5 78 0 150-76 9-152 0-5-72 0-150Z" />
        </clipPath>
      </defs>
      <path className={t.costura} d="M34 10l8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 4 4v32H34Z" />
      <path className={t.bolsa} d="M30 40q90-7 180 0 14 126 4 258-94 14-188 0Q16 166 30 40Z" />
      <path className={t.costura} d="M31 48q89-7 178 0v4q-89-7-178 0Z" />
      {etiqueta && (
        <text className={`${t.texto} font-titulo`} textAnchor="middle" fontWeight="700" fontSize={cuerpo} letterSpacing="-0.5">
          {lineas.map((l, i) => (
            <tspan key={i} x="120" y={(lineas.length === 1 ? 97 : 83) + i * (cuerpo * 0.98)}>
              {l}
            </tspan>
          ))}
        </text>
      )}
      <g clipPath={`url(#${id}v)`}>
        <rect x="30" y="110" width="180" height="180" className={tono === "gris" ? "fill-blanco" : "fill-nube"} />
        <g className="nivel-bolsa" data-nivel style={{ transform: `translateY(${128 + (1 - n) * ALTO}px)` }}>
          <path d="M120 10v200" fill="none" strokeWidth="180" className={grano[1]} />
          {[1, 2, 0].map((i) => <path key={i} d={GRANOS[i]} fill="none" strokeLinecap="round" strokeWidth={13 + i} className={grano[i]} />)}
        </g>
      </g>
      <path d="M44 128q76-10 152 0 5 78 0 150-76 9-152 0-5-72 0-150Z" fill="none" strokeWidth="4" className={t.costura.replace("fill", "stroke")} />
    </svg>
  );
}
export function transformNivel(nivel: number): string {
  return `translateY(${128 + (1 - Math.min(1, Math.max(0, nivel))) * ALTO}px)`;
}
