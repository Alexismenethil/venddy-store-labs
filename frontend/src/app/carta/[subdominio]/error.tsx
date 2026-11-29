'use client';

import { CartaNoDisponible } from './carta-no-disponible';

export default function ErrorDeCarta({ retry }: { retry: () => void }) {
  return <CartaNoDisponible alReintentar={retry} />;
}
