import type { Metadata } from 'next';
import { CreaTuNegocio } from '@/componentes/alta/crea-tu-negocio';
import { serifDePortada } from '@/componentes/portada/fuente-de-portada';
import '@/componentes/portada/portada.css';

export const metadata: Metadata = {
  title: 'Crea tu negocio con IA',
  description: 'Describe tu negocio y recibe su nombre, sus colores y su primera carta.',
};

export default function PaginaDeAlta() {
  return (
    <div
      className={`portada ${serifDePortada.variable} relative isolate min-h-dvh overflow-hidden`}
    >
      <header className="relative z-20 flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
        <a href="/" aria-label="Venddy Store, inicio" className="portada-marca">
          <span aria-hidden="true" className="portada-sello">
            v
          </span>
          venddy
        </a>
      </header>
      <main className="relative z-20 px-6 pt-12 pb-24 sm:px-10 sm:pt-16">
        <CreaTuNegocio />
      </main>
    </div>
  );
}
