import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EspacioDelPersonal } from '@/componentes/personal/espacio-del-personal';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import { esSubdominioDeNegocio } from '@/lib/subdominio';
import { leerCarta } from '../../carta/[subdominio]/leer-carta';

export const metadata: Metadata = {
  title: 'Acceso del personal',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ subdominio: string }> };

async function PersonalDelNegocio({ params }: Props) {
  const { subdominio } = await params;
  if (!esSubdominioDeNegocio(subdominio)) notFound();
  const lectura = await leerCarta(subdominio);
  if (lectura.estado === 'no-encontrada') notFound();
  if (lectura.estado === 'no-disponible') {
    return (
      <main className="grid min-h-dvh place-content-center p-8 text-center">
        <h1 className="font-display text-4xl">El negocio no está disponible</h1>
        <p className="mt-3 text-tinta-suave">Vuelve a intentar en unos instantes.</p>
        <form className="mt-4">
          <button type="submit" className="min-h-11 rounded-full bg-marca px-6 text-sobre-marca">
            Reintentar
          </button>
        </form>
      </main>
    );
  }
  const { tema, negocio } = lectura.carta;
  return (
    <TemaDeCarta tema={tema} className="min-h-dvh">
      <EspacioDelPersonal subdominio={subdominio} nombre={negocio.nombre} />
    </TemaDeCarta>
  );
}

export default function PaginaDePersonal(props: Props) {
  return (
    <Suspense
      fallback={
        <main aria-busy="true" className="grid min-h-dvh place-content-center">
          Cargando acceso…
        </main>
      }
    >
      <PersonalDelNegocio {...props} />
    </Suspense>
  );
}
