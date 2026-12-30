/** Dibujos propios. Se reemplazan por fotos de la familia desde Ajustes. */

export function Perro({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true">
      <path className="fill-tinta" d="M42 44C20 40 6 62 10 92c3 22 16 30 28 24l14-50ZM158 44c22-4 36 18 32 48-3 22-16 30-28 24l-14-50Z" />
      <path className="fill-blanco" d="M100 20c44 0 66 28 66 70 0 38-26 74-66 74s-66-36-66-74c0-42 22-70 66-70Z" />
      <path className="fill-naranja" d="M106 20c42 2 60 32 60 70-2 6-10 12-24 12-26 0-38-22-38-50Z" />
      <circle cx="72" cy="80" r="9" className="fill-tinta" /><circle cx="132" cy="80" r="9" className="fill-tinta" />
      <circle cx="75" cy="77" r="3" className="fill-blanco" /><circle cx="135" cy="77" r="3" className="fill-blanco" />
      <path className="fill-tinta" d="M84 104c0-8 32-8 32 0 0 9-9 16-16 16s-16-7-16-16Z" />
      <path d="M100 118v10c0 9-20 11-24 2M100 128c0 9 20 11 24 2" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-tinta" />
    </svg>
  );
}
export function Gato({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true">
      <path className="fill-tinta" d="M36 14c-4 0-8 60-2 82h132c6-22 2-82-2-82-10 0-32 20-40 28H76C68 34 46 14 36 14Z" />
      <path className="fill-tinta" d="M100 36c44 0 70 26 70 62s-28 64-70 64-70-28-70-64 26-62 70-62Z" />
      <path className="fill-naranja" d="M44 32c4 2 14 10 20 16-8 4-14 10-18 17-3-11-4-25-2-33ZM156 32c-4 2-14 10-20 16 8 4 14 10 18 17 3-11 4-25 2-33Z" />
      <ellipse cx="70" cy="94" rx="15" ry="16" className="fill-blanco" /><ellipse cx="130" cy="94" rx="15" ry="16" className="fill-blanco" />
      <ellipse cx="70" cy="95" rx="5" ry="12" className="fill-tinta" /><ellipse cx="130" cy="95" rx="5" ry="12" className="fill-tinta" />
      <path className="fill-naranja" d="M90 116h20l-10 10Z" />
      <path d="M100 126v5c0 8-14 9-18 2M100 131c0 8 14 9 18 2M48 118l-30-5M48 128l-28 6M152 118l30-5M152 128l28 6" fill="none" strokeWidth="3.500" strokeLinecap="round" className="stroke-blanco" />
    </svg>
  );
}
export function Bandeja({ className }: { className?: string }) {
  const piedras = [[52, 62, 13], [78, 52, 15], [106, 48, 16], [134, 53, 14], [156, 64, 11], [66, 72, 13], [94, 68, 15], [122, 69, 14], [146, 76, 11]];
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true">
      {piedras.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.8} className={i % 3 === 0 ? "fill-blanco" : i % 3 === 1 ? "fill-niebla" : "fill-borde"} />
      ))}
      <path className="fill-naranja" d="M14 76h172l-16 74a10 10 0 0 1-10 8H40a10 10 0 0 1-10-8Z" />
      <path className="fill-naranja-hondo" d="M8 74h184a6 6 0 0 1 0 14H8a6 6 0 0 1 0-14Z" />
    </svg>
  );
}
/** Para la cápsula del titular: un perro frente al plato vacío. */
export function EscenaPlato() {
  return (
    <svg viewBox="0 0 210 96" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <rect width="210" height="96" className="fill-azul" />
      <g transform="translate(16 4) scale(.62)">
        <path className="fill-tinta" d="M42 44C20 40 6 62 10 92c3 22 16 30 28 24l14-50ZM158 44c22-4 36 18 32 48-3 22-16 30-28 24l-14-50Z" />
        <path className="fill-blanco" d="M100 20c44 0 66 28 66 70 0 38-26 74-66 74s-66-36-66-74c0-42 22-70 66-70Z" />
        <path className="fill-naranja" d="M106 20c42 2 60 32 60 70-2 6-10 12-24 12-26 0-38-22-38-50Z" />
        <circle cx="76" cy="84" r="10" className="fill-tinta" /><circle cx="136" cy="84" r="10" className="fill-tinta" />
        <path className="fill-tinta" d="M88 108c0-8 32-8 32 0 0 9-9 16-16 16s-16-7-16-16Z" />
      </g>
      <path className="fill-naranja" d="M136 66h54l8 24h-70Z" /><ellipse cx="163" cy="66" rx="27" ry="6" className="fill-tinta" />
    </svg>
  );
}
/** La bolsa que ya llegó a la puerta. */
export function EscenaPuerta() {
  return (
    <svg viewBox="0 0 210 96" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <rect width="210" height="96" className="fill-naranja" />
      <path className="fill-tinta" d="M112 6h62v90h-62Z" /><circle cx="164" cy="56" r="4" className="fill-naranja" />
      <path className="fill-tinta-suave" d="M120 14h46v24h-46Z" /><path className="fill-naranja-hondo" d="M0 88h210v8H0Z" />
      <g transform="rotate(-6 74 60)"><path className="fill-azul-hondo" d="M50 14l5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4v14H50Z" /><path className="fill-azul" d="M48 26q26-3 52 0 5 34 2 64-28 4-56 0-3-34 2-64Z" /><path className="fill-blanco" d="M56 46q18-2 36 0 2 18 0 34-18 2-36 0-2-16 0-34Z" /><path className="fill-naranja" d="M55 58q19-4 38 0 1 12-1 22-18 2-36 0-2-10-1-22Z" /></g>
    </svg>
  );
}
