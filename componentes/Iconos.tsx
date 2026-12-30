import type { ReactNode } from "react";

function icono(contenido: ReactNode) {
  return function Icono({ className = "size-6" }: { className?: string }) {
    return (
      <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {contenido}
      </svg>
    );
  };
}
export const Carrito = icono(<><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></>);
export const Buscar = icono(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>);
export const Mas = icono(<path d="M12 5v14M5 12h14" />);
export const Menos = icono(<path d="M5 12h14" />);
export const Flecha = icono(<path d="M5 12h14m-6-6 6 6-6 6" />);
export const Atras = icono(<path d="M19 12H5m6-6-6 6 6 6" />);
export const Copiar = icono(<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>);
export const Tilde = icono(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const Cerrar = icono(<path d="M6 6l12 12M18 6 6 18" />);
export const Menu = icono(<path d="M4 7h16M4 12h16M4 17h16" />);
export const Persona = icono(<><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" /></>);
export const Casa = icono(<path d="m4 11 8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1Z" />);
export const Lista = icono(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />);
export const Reparto = icono(<><path d="M3 16V7a1 1 0 0 1 1-1h10v10M14 9h3.5L21 12.5V16h-1.5M9.500 16H14" /><circle cx="7.500" cy="17" r="2" /><circle cx="17.500" cy="17" r="2" /></>);
export const Etiqueta = icono(<><path d="M4 5v6.500l8.500 8.500 7-7L11 4.500H4.500A.5.5 0 0 0 4 5Z" /><path d="M8 8.500h.01" /></>);
export const Mapa = icono(<><path d="M12 21s6.500-5.700 6.500-11a6.500 6.500 0 0 0-13 0c0 5.300 6.500 11 6.500 11Z" /><circle cx="12" cy="10" r="2.300" /></>);
export const Alerta = icono(<path d="M12 4 2.800 19.500h18.400ZM12 10v4.500M12 17h.01" />);
export const Subir = icono(<path d="M12 16V5m-5 5 5-5 5 5M5 19h14" />);
export const Bajar = icono(<path d="M12 5v11m-5-5 5 5 5-5M5 19h14" />);
export const Calendario = icono(<><rect x="4" y="5.500" width="16" height="14.500" rx="2" /><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" /></>);
export const Puntos = icono(<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" strokeWidth="3" />);
export const Lapiz = icono(<path d="M4 20l.9-4L16 5l3 3L8 19.100Z" />);

export function WhatsApp({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M12 2.500a9.400 9.400 0 0 0-8.100 14.200L2.700 21.300l4.700-1.200A9.400 9.400 0 1 0 12 2.500Zm0 1.800a7.600 7.600 0 1 1-3.900 14.100l-.3-.2-2.500.7.700-2.500-.2-.3A7.600 7.600 0 0 1 12 4.300ZM8.700 7.300c-.2 0-.5.100-.7.300-.7.700-1 1.500-.9 2.400.200 1.200.900 2.400 1.900 3.500 1.200 1.300 2.500 2.200 4 2.600 1 .3 1.900.1 2.600-.4.400-.3.700-.8.700-1.300 0-.2 0-.4-.2-.5l-1.900-.9c-.2-.1-.4-.1-.6.1l-.7.9c-.1.1-.3.2-.5.1-1.500-.6-2.600-1.600-3.300-3-.1-.2 0-.4.1-.5l.5-.6c.1-.1.2-.3.1-.5l-.8-1.800c-.1-.3-.2-.4-.3-.4Z" />
    </svg>
  );
}
