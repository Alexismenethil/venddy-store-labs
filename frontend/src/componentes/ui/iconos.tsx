import type { ReactNode, SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement>;

function Trazo({ children, ...props }: Props & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconoMas = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 5v14M5 12h14" />
  </Trazo>
);

export const IconoMenos = (props: Props) => (
  <Trazo {...props}>
    <path d="M5 12h14" />
  </Trazo>
);

export const IconoCerrar = (props: Props) => (
  <Trazo {...props}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Trazo>
);

export const IconoAbajo = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 5v14m-6-6 6 6 6-6" />
  </Trazo>
);

export const IconoIrA = (props: Props) => (
  <Trazo {...props}>
    <path d="M7 17 17 7M9 7h8v8" />
  </Trazo>
);

export const IconoSiguiente = (props: Props) => (
  <Trazo {...props}>
    <path d="m9 18 6-6-6-6" />
  </Trazo>
);

export const IconoCheck = (props: Props) => (
  <Trazo {...props}>
    <path d="M20 6 9 17l-5-5" />
  </Trazo>
);

export const IconoPapelera = (props: Props) => (
  <Trazo {...props}>
    <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 5v6m4-6v6" />
  </Trazo>
);

export const IconoAviso = (props: Props) => (
  <Trazo {...props}>
    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01" />
  </Trazo>
);

export const IconoMesa = (props: Props) => (
  <Trazo {...props}>
    <path d="M3 8h18M6 8v12m12-12v12M8 4h8" />
  </Trazo>
);

export const IconoBolsa = (props: Props) => (
  <Trazo {...props}>
    <path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Zm4 0a3 3 0 0 1 6 0" />
  </Trazo>
);

export const IconoCocina = (props: Props) => (
  <Trazo {...props}>
    <path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 11V8M10 8h4M3 21h18" />
  </Trazo>
);

export const IconoDespacho = (props: Props) => (
  <Trazo {...props}>
    <path d="M3 7h18v13H3zM2 3h20v4H2zM9 11h6m-6 4h6" />
  </Trazo>
);

export const IconoSonido = ({ silenciado, ...props }: Props & { silenciado?: boolean }) => (
  <Trazo {...props}>
    <path d="M3 9h4l5-4v14l-5-4H3z" />
    {silenciado ? (
      <path d="m16 9 5 6m0-6-5 6" />
    ) : (
      <path d="M16 9a5 5 0 0 1 0 6m2-8a8 8 0 0 1 0 10" />
    )}
  </Trazo>
);

export const IconoDevolver = (props: Props) => (
  <Trazo {...props}>
    <path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v3" />
  </Trazo>
);

export const IconoCaja = (props: Props) => (
  <Trazo {...props}>
    <path d="M4 5h16v5H4zM3 10h18v10H3zM9 15h6M7 3h10" />
  </Trazo>
);

export const IconoNota = (props: Props) => (
  <Trazo {...props}>
    <path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6m-6 4h3" />
  </Trazo>
);

export const IconoDescargar = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
  </Trazo>
);

export const IconoActualizar = (props: Props) => (
  <Trazo {...props}>
    <path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />
  </Trazo>
);

export const IconoSube = (props: Props) => (
  <Trazo {...props}>
    <path d="m3 17 6-6 4 4 8-8m-6 0h6v6" />
  </Trazo>
);

export const IconoBaja = (props: Props) => (
  <Trazo {...props}>
    <path d="m3 7 6 6 4-4 8 8m-6 0h6v-6" />
  </Trazo>
);

export const IconoGrafico = (props: Props) => (
  <Trazo {...props}>
    <path d="M4 20h16M7 16v-5m5 5V7m5 9v-8" />
  </Trazo>
);

export const IconoUsuario = (props: Props) => (
  <Trazo {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Trazo>
);

export const IconoEquipo = (props: Props) => (
  <Trazo {...props}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8" />
  </Trazo>
);

export const IconoRecibo = (props: Props) => (
  <Trazo {...props}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </Trazo>
);

export const IconoReloj = (props: Props) => (
  <Trazo {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Trazo>
);

export const IconoAnterior = (props: Props) => (
  <Trazo {...props}>
    <path d="m15 18-6-6 6-6" />
  </Trazo>
);

export const IconoBuscar = (props: Props) => (
  <Trazo {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Trazo>
);

export const IconoInicio = (props: Props) => (
  <Trazo {...props}>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </Trazo>
);

export const IconoMenu = (props: Props) => (
  <Trazo {...props}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </Trazo>
);

export const IconoCarta = (props: Props) => (
  <Trazo {...props}>
    <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20" />
  </Trazo>
);

export const IconoStock = (props: Props) => (
  <Trazo {...props}>
    <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
    <path d="m3 8 9 5 9-5M12 13v8" />
  </Trazo>
);

export const IconoQr = (props: Props) => (
  <Trazo {...props}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.5 21H21v-3.5" />
  </Trazo>
);

export const IconoCapas = (props: Props) => (
  <Trazo {...props}>
    <path d="m12 3 9 5-9 5-9-5z" />
    <path d="m3 13 9 5 9-5" />
  </Trazo>
);

export const IconoSalir = (props: Props) => (
  <Trazo {...props}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
  </Trazo>
);

export const IconoCorona = (props: Props) => (
  <Trazo {...props}>
    <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
  </Trazo>
);

export const IconoLapiz = (props: Props) => (
  <Trazo {...props}>
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
  </Trazo>
);

export const IconoCorazon = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" />
  </Trazo>
);

export const IconoCalendario = (props: Props) => (
  <Trazo {...props}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4m8-4v4" />
  </Trazo>
);

export const IconoEnviar = (props: Props) => (
  <Trazo {...props}>
    <path d="m21 3-9.5 9.5M21 3l-6.5 18-3-8.5L3 9.5Z" />
  </Trazo>
);

export const IconoFuego = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.3 2.4-5.4 3.8-7.4.4 1.9 1.4 3 2.6 3.6C11.8 7.1 13 4.4 15 3c.3 3 3.9 5.8 3.9 11.2C18.9 18.2 15.9 21 12 21Z" />
  </Trazo>
);

export const IconoMoneda = (props: Props) => (
  <Trazo {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.6 5.8 4.3 0 1.4-1.3 2.2-3 2.2-1.4 0-2.5-.6-3-1.5M12 6.3v1.5m0 8.4v1.5" />
  </Trazo>
);

export const IconoChispa = (props: Props) => (
  <Trazo {...props}>
    <path d="M12 3.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7Z" />
    <path d="M19 3v3M17.5 4.5h3" />
  </Trazo>
);
