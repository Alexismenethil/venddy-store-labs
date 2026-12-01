'use client';

import { useId, useState } from 'react';
import { CabeceraDeSeccion } from '@/componentes/carta/cabecera-de-seccion';
import { PestanaDeSeccion } from '@/componentes/carta/pestana-de-seccion';
import { RejillaDeSeccion } from '@/componentes/carta/rejilla-de-seccion';
import type { SeccionDeCarta } from '@/lib/api';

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
        <CabeceraDeSeccion
          id={`${id}-titulo`}
          nombre={seccion.nombre}
          numero={activa + 1}
          cantidad={seccion.productos.length}
          nivel={3}
        />
        <RejillaDeSeccion productos={seccion.productos} />
      </section>
    </div>
  );
}
