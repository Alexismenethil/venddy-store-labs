import type { MedioDePago } from '@/lib/api-de-caja';

export const MEDIOS: ReadonlyArray<{
  id: MedioDePago;
  nombre: string;
  logo: string;
  color: string;
}> = [
  { id: 'efectivo', nombre: 'Efectivo', logo: '/pagos/efectivo.webp', color: '#2f9e44' },
  { id: 'yape', nombre: 'Yape', logo: '/pagos/yape.webp', color: '#7b2c8f' },
  { id: 'plin', nombre: 'Plin', logo: '/pagos/plin.webp', color: '#15aabf' },
  { id: 'tarjeta', nombre: 'Tarjeta', logo: '/pagos/tarjeta.svg', color: '#4263eb' },
  {
    id: 'transferencia',
    nombre: 'Transferencia',
    logo: '/pagos/transferencia.svg',
    color: '#f08c00',
  },
];

export const medioDe = (id: MedioDePago) =>
  MEDIOS.find((medio) => medio.id === id) ?? (MEDIOS[0] as (typeof MEDIOS)[number]);
export const nombreDelMedio = (id: MedioDePago) =>
  MEDIOS.find((medio) => medio.id === id)?.nombre ?? id;
