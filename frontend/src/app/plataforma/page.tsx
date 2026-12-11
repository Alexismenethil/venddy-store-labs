import type { Metadata } from 'next';
import { IngresoDePlataforma } from '@/componentes/plataforma/ingreso-de-plataforma';
import { NegociosDeLaPlataforma } from '@/componentes/plataforma/negocios-de-la-plataforma';
import { SesionDePlataforma } from '@/componentes/plataforma/sesion-de-plataforma';

export const metadata: Metadata = {
  title: 'Plataforma',
  robots: { index: false, follow: false },
};

export default function PaginaDePlataforma() {
  return (
    <SesionDePlataforma>
      <IngresoDePlataforma>
        <NegociosDeLaPlataforma />
      </IngresoDePlataforma>
    </SesionDePlataforma>
  );
}
