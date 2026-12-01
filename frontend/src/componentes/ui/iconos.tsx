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
