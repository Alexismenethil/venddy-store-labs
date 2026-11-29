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
    'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors',
    foto ? 'py-1 pr-4 pl-1' : 'px-5',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento',
    activa ? 'bg-marca text-sobre-marca' : 'text-tinta-suave hover:bg-superficie hover:text-tinta',
  );

  if (href) {
    return (
      <a href={href} aria-current={activa || undefined} className={clase}>
        {foto && (
          <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-superficie">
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
