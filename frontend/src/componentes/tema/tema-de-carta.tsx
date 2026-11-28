import Image from 'next/image';
import type { ReactNode } from 'react';
import type { TemaResuelto } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { variablesDelTema } from './variables-del-tema';

interface Props {
  tema: TemaResuelto;
  fotoDeFondo?: string;
  className?: string;
  children: ReactNode;
}

export function TemaDeCarta({ tema, fotoDeFondo, className, children }: Props) {
  const conFoto = tema.estiloDeFondo === 'foto' && fotoDeFondo !== undefined;

  return (
    <div
      data-tema={tema.paleta}
      style={variablesDelTema(tema)}
      className={unirClases(
        'relative isolate bg-fondo bg-(image:--tema-grano) font-texto text-tinta',
        className,
      )}
    >
      {conFoto && (
        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
          <Image src={fotoDeFondo} alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-fondo opacity-(--tema-velo)" />
        </div>
      )}
      {children}
    </div>
  );
}
