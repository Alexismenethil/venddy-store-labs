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

export function PestanaDeSeccion({ activa, onSeleccionar, href, foto, children }: Props) {
  const clase = unirClases(
    'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-display text-[0.95rem] leading-tight transition-[background-color,color,box-shadow] duration-300 ease-suave sm:text-[1.05rem]',
    foto ? 'py-1 pr-4 pl-1' : 'px-5',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento',
    activa ? 'bg-marca text-sobre-marca shadow-suave' : 'text-tinta hover:bg-tinta/5',
  );

  if (href) {
    return (
      <a href={href} aria-current={activa || undefined} className={clase}>
        {foto && (
          <span
            className={unirClases(
              'relative size-9 shrink-0 overflow-hidden rounded-full bg-fondo ring-2 transition-[box-shadow] duration-300',
              activa ? 'ring-sobre-marca/40' : 'ring-transparent',
            )}
          >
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
    <button type="button" aria-pressed={activa} onClick={onSeleccionar} className={clase}>
      {children}
    </button>
  );
}
