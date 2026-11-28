import { unirClases } from '@/lib/clases';

export function formatearSoles(centimos: number): string {
  const soles = Math.trunc(centimos / 100);
  const resto = String(centimos % 100).padStart(2, '0');
  return `S/ ${soles}.${resto}`;
}

export function Precio({ centimos, className }: { centimos: number; className?: string }) {
  return (
    <span className={unirClases('whitespace-nowrap font-display tabular-nums', className)}>
      {formatearSoles(centimos)}
    </span>
  );
}
