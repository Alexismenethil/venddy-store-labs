import Image from 'next/image';
import type { MedioDePago } from '@/lib/api-de-caja';
import { unirClases } from '@/lib/clases';
import { medioDe } from './medios-de-pago';

export function LogoDeMedio({ medio, className }: { medio: MedioDePago; className?: string }) {
  return (
    <Image
      src={medioDe(medio).logo}
      alt=""
      width={40}
      height={40}
      unoptimized
      draggable={false}
      data-medio={medio}
      className={unirClases('size-7 shrink-0 select-none object-contain', className)}
    />
  );
}
