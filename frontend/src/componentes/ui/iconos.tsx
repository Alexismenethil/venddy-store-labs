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
