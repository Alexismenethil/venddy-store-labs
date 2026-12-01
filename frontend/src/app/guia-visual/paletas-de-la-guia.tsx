import Link from 'next/link';
import type { Previsualizar } from '@/componentes/tema/personalizador';
import { consultarPaletas } from '@/lib/api';
import { GuiaVisual } from './guia-visual';

export async function PaletasDeLaGuia({ previsualizar }: { previsualizar: Previsualizar }) {
  const paletas = await consultarPaletas().catch(() => []);
  if (paletas.length === 0) return <SinPaletas />;
  return <GuiaVisual paletas={paletas} previsualizar={previsualizar} />;
}

function SinPaletas() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24 sm:px-10">
      <div className="rounded-3xl border border-linea bg-superficie p-8 sm:p-12">
        <h2 className="font-display text-3xl">No pudimos cargar las paletas</h2>
        <p className="mt-3 max-w-xl text-tinta-suave">
          La guía necesita la API de Venddy. Comprueba que esté en marcha y vuelve a intentarlo.
        </p>
        <Link
          href="/guia-visual"
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-marca px-6 font-semibold text-sobre-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          Reintentar
        </Link>
      </div>
    </section>
  );
}
