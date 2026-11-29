import Image from 'next/image';
import type { ReactNode } from 'react';
import { unirClases } from '@/lib/clases';

interface Props {
  nombre: string;
  foto?: string | null;
  prioritaria?: boolean;
  agotado?: boolean;
  destacada?: boolean;
  children?: ReactNode;
}

export function FotoDeProducto({
  nombre,
  foto,
  agotado = false,
  destacada = false,
  prioritaria,
  children,
}: Props) {
  return (
    <div
      className={unirClases(
        'relative w-full overflow-hidden rounded-foto bg-superficie',
        destacada ? 'aspect-5/4 sm:aspect-4/5' : 'aspect-4/5',
      )}
    >
      {foto ? (
        <Image
          src={foto}
          alt={nombre}
          fill
          loading={prioritaria ? 'eager' : 'lazy'}
          fetchPriority={prioritaria === undefined ? undefined : prioritaria ? 'high' : 'low'}
          quality={prioritaria ? 60 : undefined}
          sizes={
            destacada
              ? '(min-width: 640px) 20rem, calc(100vw - 2.5rem)'
              : '(min-width: 1024px) 22rem, 46vw'
          }
          className={unirClases('object-cover', agotado && 'grayscale')}
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center bg-marca font-display text-6xl text-sobre-marca"
        >
          {inicial(nombre)}
        </span>
      )}
      {children}
    </div>
  );
}

function inicial(nombre: string): string {
  return nombre.match(/\p{L}/u)?.[0]?.toLocaleUpperCase('es-PE') ?? '·';
}
