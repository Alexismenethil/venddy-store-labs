import Image from 'next/image';
import type { ReactNode } from 'react';
import { unirClases } from '@/lib/clases';

type Props = {
  activa: boolean;
  children: ReactNode;
} & (
  | { href: string; foto?: string | null; onSeleccionar?: never }
  | { href?: never; foto?: never; onSeleccionar: () => void }
);

export const clasesDePestana = (conFoto: boolean) =>
  unirClases(
    'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-display text-[0.95rem] leading-tight sm:text-[1.05rem]',
    conFoto ? 'py-1 pr-4 pl-1' : 'px-5',
  );

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento';

export function PestanaDeSeccion({ activa, onSeleccionar, href, foto, children }: Props) {
  if (href) {
    return (
      <a
        href={href}
        aria-current={activa || undefined}
        className={unirClases(
          clasesDePestana(Boolean(foto)),
          'relative text-tinta/80 transition-colors duration-300 hover:text-tinta',
          foco,
        )}
      >
        {foto && (
          <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-fondo">
            <Image
              src={foto}
              alt=""
              fill
              fetchPriority="low"
              sizes="36px"
              className="object-cover"
            />
          </span>
        )}
        {children}
      </a>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={activa}
      onClick={onSeleccionar}
      className={unirClases(
        clasesDePestana(false),
        'transition-[background-color,color,box-shadow] duration-300 ease-suave',
        foco,
        activa ? 'bg-marca text-sobre-marca shadow-suave' : 'text-tinta hover:bg-tinta/5',
      )}
    >
      {children}
    </button>
  );
}
