import { unirClases } from '@/lib/clases';

export function formatearSoles(centimos: number): string {
  const soles = Math.trunc(centimos / 100);
  const resto = String(centimos % 100).padStart(2, '0');
  return `S/ ${soles}.${resto}`;
}

export function Precio({
  centimos,
  className,
  desde = false,
}: {
  centimos: number;
  className?: string;
  desde?: boolean;
}) {
  return (
    <span
      className={unirClases('whitespace-nowrap font-display lining-nums tabular-nums', className)}
    >
      {(desde ? 'Desde ' : '') + formatearSoles(centimos)}
    </span>
  );
}
