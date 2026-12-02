import { useId } from 'react';
import { unirClases } from '@/lib/clases';

export function Curva({ valores, className }: { valores: number[]; className?: string }) {
  const id = useId();
  if (valores.length < 2) return null;
  const maximo = Math.max(...valores, 1);
  const puntos = valores.map(
    (valor, i) => [(i / (valores.length - 1)) * 100, 30 - (valor / maximo) * 26] as const,
  );
  const linea = puntos
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join('');
  const [ultimoX, ultimoY] = puntos.at(-1) ?? [100, 30];
  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={unirClases('overflow-visible', className)}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linea}L100,32L0,32Z`} fill={`url(#${id})`} />
      <path
        d={linea}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={ultimoX}
        cy={ultimoY}
        r="2.6"
        fill="currentColor"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
