import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CartaPublica } from '@/componentes/carta/carta-publica';
import { CartaNoDisponible } from './carta-no-disponible';
import { leerCarta } from './leer-carta';

type Props = { params: Promise<{ subdominio: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdominio } = await params;
  const lectura = await leerCarta(subdominio);
  if (lectura.estado === 'disponible') return { title: lectura.carta.negocio.nombre };
  return {
    title: lectura.estado === 'no-encontrada' ? 'Carta no encontrada' : 'Carta no disponible',
    robots: { index: false },
  };
}

async function ContenidoDeCarta({ params }: Props) {
  const { subdominio } = await params;
  const lectura = await leerCarta(subdominio);
  if (lectura.estado === 'no-encontrada') notFound();
  if (lectura.estado === 'no-disponible') return <CartaNoDisponible />;
  return <CartaPublica carta={lectura.carta} />;
}

function EsqueletoDeCarta() {
  return (
    <main
      aria-busy="true"
      aria-label="Cargando carta"
      className="mx-auto min-h-dvh max-w-6xl px-5 pt-12"
    >
      <div aria-hidden="true" className="animate-pulse">
        <div className="mx-auto h-12 w-2/3 max-w-80 rounded-full bg-linea" />
        <div className="mt-8 h-14 rounded-full bg-superficie" />
        <div className="mt-8 h-10 w-1/2 rounded-full bg-linea" />
        <div className="mt-6 aspect-5/4 rounded-3xl bg-superficie sm:max-w-80" />
      </div>
    </main>
  );
}

export default function PaginaDeCarta({ params }: Props) {
  return (
    <Suspense fallback={<EsqueletoDeCarta />}>
      <ContenidoDeCarta params={params} />
    </Suspense>
  );
}
