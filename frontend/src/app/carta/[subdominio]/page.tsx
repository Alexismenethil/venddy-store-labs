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
      className="mx-auto min-h-dvh max-w-6xl px-margen pt-12 sm:pt-20"
    >
      <div aria-hidden="true" className="animate-pulse">
        <div className="mx-auto size-16 rounded-full bg-linea sm:size-20" />
        <div className="mx-auto mt-6 h-3 w-32 rounded-full bg-linea" />
        <div className="mx-auto mt-4 h-11 w-2/3 max-w-80 rounded-full bg-linea" />
        <div className="mt-12 h-13 rounded-full bg-superficie shadow-suave" />
        <div className="mt-14 h-9 w-1/2 max-w-64 rounded-full bg-linea" />
        <div className="mt-8 aspect-5/4 rounded-foto bg-superficie sm:max-w-80" />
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
