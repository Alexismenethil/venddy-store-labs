import { useId } from 'react';
import { IconoCocina } from '@/componentes/ui/iconos';
import type { CambioDeEstacion, Estacion, PersonaDelNegocio } from '@/lib/api';
import { botonSimple, panel } from './estilos';

export function TarjetaDeEstacion({
  estacion,
  secciones,
  personas,
  ocupado,
  editar,
  cambiar,
}: {
  estacion: Estacion;
  secciones: { id: string; nombre: string }[];
  personas: PersonaDelNegocio[];
  ocupado: boolean;
  editar: () => void;
  cambiar: (cambio: CambioDeEstacion) => void;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`${panel} flex flex-col gap-4 p-5 sm:p-6`}>
      <header className="flex flex-wrap items-center gap-2.5">
        <span className="grid size-11 place-items-center rounded-xl bg-fondo text-marca-texto">
          <IconoCocina className="size-5" />
        </span>
        <h3 id={id} className="flex-1 font-display text-2xl">
          {estacion.nombre}
        </h3>
        {estacion.principal && (
          <span className="rotulo rounded-full bg-marca px-2.5 py-1.5 text-sobre-marca">
            Principal
          </span>
        )}
        {!estacion.activa && <span className="rotulo text-tinta-suave">Inactiva</span>}
      </header>
      <ul aria-label="Secciones asignadas" className="flex flex-wrap gap-2">
        {secciones.map(({ id, nombre }) => (
          <li
            key={id}
            className="rounded-full border border-linea bg-fondo px-3 py-1 font-semibold text-nota"
          >
            {nombre}
          </li>
        ))}
        {secciones.length === 0 && (
          <li className="text-apoyo text-tinta-suave">Sin secciones asignadas.</li>
        )}
      </ul>
      <fieldset className="border-t border-linea pt-3">
        <legend className="rotulo pr-2 text-tinta-suave">Personal de preparación</legend>
        {personas.length === 0 && (
          <p className="text-apoyo text-tinta-suave">Sin personal activo.</p>
        )}
        {personas.map(({ id, nombre }) => {
          const asignada = estacion.personalIds.includes(id);
          const activas = estacion.personalIds.filter((personaId) =>
            personas.some((p) => p.id === personaId),
          );
          return (
            <label
              key={id}
              className="flex min-h-11 items-center justify-between gap-2 text-apoyo font-semibold"
            >
              {nombre}
              <input
                role="switch"
                type="checkbox"
                aria-checked={asignada}
                disabled={ocupado || !estacion.activa}
                checked={asignada}
                onChange={() =>
                  cambiar({
                    personalIds: asignada
                      ? activas.filter((personaId) => personaId !== id)
                      : [...activas, id],
                  })
                }
                className="size-5 accent-marca"
              />
            </label>
          );
        })}
      </fieldset>
      <div className="mt-auto flex flex-wrap gap-2">
        <button type="button" className={botonSimple} disabled={ocupado} onClick={editar}>
          Editar nombre
        </button>
        <button
          type="button"
          className={botonSimple}
          disabled={ocupado}
          onClick={() => cambiar({ activa: !estacion.activa })}
        >
          {estacion.activa ? 'Desactivar' : 'Activar'}
        </button>
      </div>
    </section>
  );
}
