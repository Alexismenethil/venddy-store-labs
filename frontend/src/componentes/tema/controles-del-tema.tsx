import type { CSSProperties, ReactNode } from 'react';
import { unirClases } from '@/lib/clases';

export function Grupo({
  leyenda,
  columna = false,
  children,
}: {
  leyenda: string;
  columna?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-tinta-suave">
        {leyenda}
      </legend>
      <div className={unirClases('flex gap-2', columna ? 'flex-col' : 'flex-wrap')}>{children}</div>
    </fieldset>
  );
}

export function Opcion({
  grupo,
  elegida,
  onElegir,
  style,
  children,
}: {
  grupo: string;
  elegida: boolean;
  onElegir: () => void;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <label
      style={style}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-linea px-4 text-sm font-medium transition-colors hover:border-tinta-suave has-checked:border-marca has-checked:bg-marca has-checked:text-sobre-marca has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento"
    >
      <input type="radio" name={grupo} checked={elegida} onChange={onElegir} className="sr-only" />
      {children}
    </label>
  );
}

export function Muestra({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-5 shrink-0 rounded-full border border-linea"
      style={{ backgroundColor: color }}
    />
  );
}
