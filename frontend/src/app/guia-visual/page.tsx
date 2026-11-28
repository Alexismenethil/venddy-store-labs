import type { Metadata } from 'next';
import { Suspense } from 'react';
import { previsualizar } from './acciones';
import { PaletasDeLaGuia } from './paletas-de-la-guia';

export const metadata: Metadata = {
  title: 'Guía visual',
  description:
    'Paletas, tipografías y componentes de la carta de Venddy Store, con contraste garantizado.',
};

const PRINCIPIOS = [
  ['7:1', 'Contraste del texto sobre el fondo y las tarjetas'],
  ['4,5:1', 'Descripciones, precios y títulos con la marca'],
  ['44 px', 'Área mínima de cada control táctil'],
];

export default function PaginaDeLaGuia() {
  return (
    <main>
      <header className="mx-auto max-w-6xl px-6 pt-16 pb-16 sm:px-10 lg:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
          Venddy Store · Guía visual
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.05] text-balance sm:text-7xl">
          La carta de cada negocio, con su propia identidad.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-tinta-suave">
          Una sola composición para todos: la foto primero, dos productos por fila en el teléfono y
          el primero de cada sección a fila completa. Cada negocio elige paleta, tipografía, forma
          de foto y fondo, y Venddy cuida que todo se lea.
        </p>
        <dl className="mt-12 grid gap-6 border-t border-linea pt-8 sm:grid-cols-3">
          {PRINCIPIOS.map(([medida, significado]) => (
            <div key={medida}>
              <dt className="font-display text-4xl text-marca-texto">{medida}</dt>
              <dd className="mt-1 text-sm text-tinta-suave">{significado}</dd>
            </div>
          ))}
        </dl>
      </header>
      <Suspense
        fallback={
          <p className="mx-auto max-w-6xl px-6 pb-24 text-tinta-suave sm:px-10">
            Cargando las paletas…
          </p>
        }
      >
        <PaletasDeLaGuia previsualizar={previsualizar} />
      </Suspense>
    </main>
  );
}
