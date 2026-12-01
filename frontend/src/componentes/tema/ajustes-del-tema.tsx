import { NOMBRES_DE_ROL } from '@/app/guia-visual/roles';
import type { ResultadoDelTema } from '@/lib/api';
import { Muestra } from './controles-del-tema';

export function AjustesDelTema({
  id,
  ajustes,
}: {
  id: string;
  ajustes: ResultadoDelTema['ajustes'];
}) {
  return (
    <section aria-labelledby={`${id}-ajustes`}>
      <h3 id={`${id}-ajustes`} className="font-display text-2xl">
        Ajustes del sistema
      </h3>
      {ajustes.length > 0 ? (
        <ul aria-labelledby={`${id}-ajustes`} className="mt-4 grid gap-3">
          {ajustes.map((ajuste) => (
            <li
              key={ajuste.color}
              className="grid gap-1 rounded-2xl border border-linea bg-superficie p-4"
            >
              <p className="font-semibold">{NOMBRES_DE_ROL[ajuste.color]}</p>
              <p className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
                <Muestra color={ajuste.original} />
                <span>{ajuste.original}</span>
                <span aria-hidden="true">→</span>
                <span className="sr-only">cambia a</span>
                <Muestra color={ajuste.final} />
                <span>{ajuste.final}</span>
              </p>
              <p className="text-sm text-tinta-suave">{ajuste.motivo}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-tinta-suave">
          Sin ajustes: los colores elegidos ya cumplen el contraste.
        </p>
      )}
    </section>
  );
}
