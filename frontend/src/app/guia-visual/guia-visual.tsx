import { Personalizador, type Previsualizar } from '@/componentes/tema/personalizador';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import type { ColoresDelTema, Paleta } from '@/lib/api';
import { SECCIONES_DE_EJEMPLO } from './ejemplos';
import { MuestraDeCarta } from './muestra-de-carta';
import { NOMBRES_DE_ROL } from './roles';

const MUESTRAS: [keyof ColoresDelTema, string][] = [
  ['fondo', 'bg-fondo'],
  ['superficie', 'bg-superficie'],
  ['tinta', 'bg-tinta'],
  ['tintaSuave', 'bg-tinta-suave'],
  ['marca', 'bg-marca'],
  ['marcaTexto', 'bg-marca-texto'],
  ['acento', 'bg-acento'],
];

interface Props {
  paletas: Paleta[];
  previsualizar: Previsualizar;
}

export function GuiaVisual({ paletas, previsualizar }: Props) {
  const [inicial] = paletas;

  return (
    <>
      {paletas.map((paleta, indice) => (
        <BloqueDePaleta key={paleta.id} paleta={paleta} numero={indice + 1} />
      ))}
      {inicial && (
        <Personalizador paletas={paletas} inicial={inicial} previsualizar={previsualizar} />
      )}
    </>
  );
}

function BloqueDePaleta({ paleta, numero }: { paleta: Paleta; numero: number }) {
  const titulo = `paleta-${paleta.id}`;

  return (
    <TemaDeCarta tema={paleta.tema} className="px-6 py-16 sm:px-10 lg:py-24">
      <section aria-labelledby={titulo} className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md">
            <p className="font-display text-2xl italic text-tinta-suave">
              {String(numero).padStart(2, '0')}
            </p>
            <h2 id={titulo} className="mt-1 font-display text-4xl text-marca-texto sm:text-5xl">
              {paleta.nombre}
            </h2>
            <p className="mt-3 text-tinta-suave">{paleta.descripcion}</p>
          </div>
          <ul
            aria-label={`Colores de ${paleta.nombre}`}
            className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4"
          >
            {MUESTRAS.map(([rol, clase]) => (
              <li key={rol} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`size-9 shrink-0 rounded-full border border-linea ${clase}`}
                />
                <span className="text-xs leading-tight">
                  <span className="block font-semibold">{NOMBRES_DE_ROL[rol]}</span>
                  <span className="tabular-nums text-tinta-suave">{paleta.tema.colores[rol]}</span>
                </span>
              </li>
            ))}
          </ul>
        </header>
        <MuestraDeCarta secciones={SECCIONES_DE_EJEMPLO} className="mt-12" />
      </section>
    </TemaDeCarta>
  );
}
