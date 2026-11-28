'use client';

import { useId, useState } from 'react';
import { PestanaDeSeccion } from '@/componentes/carta/pestana-de-seccion';
import { RejillaDeSeccion } from '@/componentes/carta/rejilla-de-seccion';
import type { SeccionDeCarta } from '@/componentes/carta/tipos';

interface Props {
  secciones: SeccionDeCarta[];
  className?: string;
}

export function MuestraDeCarta({ secciones, className }: Props) {
  const id = useId();
  const [activa, setActiva] = useState(0);
  const seccion = secciones[activa];
  if (!seccion) return null;

  return (
    <div className={className}>
      <nav aria-label="Secciones de la carta" className="-m-1 flex gap-2 overflow-x-auto p-1">
        {secciones.map((otra, indice) => (
          <PestanaDeSeccion
            key={otra.id}
            activa={indice === activa}
            onSeleccionar={() => setActiva(indice)}
          >
            {otra.nombre}
          </PestanaDeSeccion>
        ))}
      </nav>
      <section aria-labelledby={`${id}-titulo`} className="mt-8">
        <header className="mb-8 flex items-end gap-4 border-b border-linea pb-4">
          <span
            aria-hidden="true"
            className="font-display text-4xl italic leading-none text-tinta-suave"
          >
            {String(activa + 1).padStart(2, '0')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
              Selección de la casa
            </p>
            <h3
              id={`${id}-titulo`}
              className="mt-1 font-display text-3xl leading-none text-tinta sm:text-4xl"
            >
              {seccion.nombre}
            </h3>
          </div>
          <p className="hidden shrink-0 text-xs font-semibold uppercase tracking-[0.15em] text-tinta-suave sm:block">
            {seccion.productos.length} productos
          </p>
        </header>
        <RejillaDeSeccion productos={seccion.productos} />
      </section>
    </div>
  );
}
