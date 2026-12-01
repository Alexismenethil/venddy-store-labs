import type { ReactNode } from 'react';
import { IconoBaja, IconoMenos, IconoSube } from '@/componentes/ui/iconos';
import { porcentaje } from './formato';

export function Variacion({
  valor,
  detalle,
  className = '',
}: {
  valor: number | null;
  detalle: ReactNode;
  className?: string;
}) {
  if (valor === null) return <p className={`text-nota text-tinta-suave ${className}`}>{detalle}</p>;
  const redondo = Math.round(valor * 100);
  const Icono = redondo > 0 ? IconoSube : redondo < 0 ? IconoBaja : IconoMenos;
  const tono = redondo > 0 ? 'reporte-sube' : redondo < 0 ? 'reporte-baja' : 'bg-fondo text-tinta';
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-nota ${className}`}>
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold tabular-nums ${tono}`}
      >
        <Icono className="size-3.5 shrink-0" />
        {porcentaje(valor)}
      </span>
      <span className="text-tinta-suave">{detalle}</span>
    </p>
  );
}

export function BarraDeParte({ parte }: { parte: number }) {
  return (
    <span
      aria-hidden="true"
      className="reporte-pista mt-2 block h-1.5 overflow-hidden rounded-full"
    >
      {parte > 0 && (
        <span
          className="block h-full rounded-full bg-marca"
          style={{ width: `${Math.max(2, Math.min(1, parte) * 100)}%` }}
        />
      )}
    </span>
  );
}

export function Encabezado({
  id,
  titulo,
  detalle,
}: {
  id: string;
  titulo: string;
  detalle: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 id={id} className="font-display text-2xl">
        {titulo}
      </h3>
      <p className="text-nota text-tinta-suave">{detalle}</p>
    </div>
  );
}
