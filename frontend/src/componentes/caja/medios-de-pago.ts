import type { MedioDePago } from '@/lib/api-de-caja';

export const MEDIOS: ReadonlyArray<{ id: MedioDePago; nombre: string; icono: string }> = [
  {
    id: 'efectivo',
    nombre: 'Efectivo',
    icono: 'M2 6h20v12H2zM10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM5 9h1m12 6h1',
  },
  { id: 'yape', nombre: 'Yape', icono: 'M7 2h10v20H7zM10 6h4m-4 11h4m-4-6h4' },
  {
    id: 'plin',
    nombre: 'Plin',
    icono: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h3v3h-3zm4 4h2v2h-2z',
  },
  { id: 'tarjeta', nombre: 'Tarjeta', icono: 'M2 5h20v14H2zM2 9h20M5 15h4' },
  {
    id: 'transferencia',
    nombre: 'Transferencia',
    icono: 'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
  },
];
export const nombreDelMedio = (id: MedioDePago) =>
  MEDIOS.find((medio) => medio.id === id)?.nombre ?? id;
