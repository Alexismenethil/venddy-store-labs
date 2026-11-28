import type { ReactNode } from 'react';
import { unirClases } from '@/lib/clases';

interface Props {
  activa: boolean;
  onSeleccionar: () => void;
  children: ReactNode;
}

export function PestanaDeSeccion({ activa, onSeleccionar, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      onClick={onSeleccionar}
      className={unirClases(
        'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento',
        activa
          ? 'bg-marca text-sobre-marca'
          : 'text-tinta-suave hover:bg-superficie hover:text-tinta',
      )}
    >
      {children}
    </button>
  );
}
