import { inicial } from '@/componentes/carta/foto-de-producto';
import { unirClases } from '@/lib/clases';

export function Avatar({
  nombre,
  foto,
  className,
  invertido = false,
}: {
  nombre: string;
  foto?: string | null;
  className?: string;
  invertido?: boolean;
}) {
  if (foto)
    return (
      // biome-ignore lint/performance/noImgElement: la foto llega de Google y no pasa por el optimizador.
      <img
        src={foto}
        alt=""
        referrerPolicy="no-referrer"
        className={unirClases(
          'shrink-0 rounded-full object-cover ring-2 ring-superficie',
          className,
        )}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={unirClases(
        'grid shrink-0 place-items-center rounded-full font-display italic',
        invertido ? 'bg-sobre-marca text-marca' : 'bg-marca text-sobre-marca',
        className,
      )}
    >
      {inicial(nombre)}
    </span>
  );
}
