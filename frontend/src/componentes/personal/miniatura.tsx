import Image from 'next/image';
import { inicial } from '@/componentes/carta/foto-de-producto';

export function Miniatura({
  foto,
  nombre,
  clase = 'size-14',
}: {
  foto: string | null;
  nombre: string;
  clase?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-fondo font-display text-2xl italic text-marca-texto ${clase}`}
    >
      {foto ? (
        <Image src={foto} alt="" fill sizes="72px" className="object-cover" />
      ) : (
        inicial(nombre)
      )}
    </span>
  );
}
