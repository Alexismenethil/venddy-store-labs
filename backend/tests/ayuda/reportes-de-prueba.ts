import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

interface PagoDePrueba {
  medio: 'efectivo' | 'yape' | 'plin' | 'tarjeta' | 'transferencia';
  montoCentimos: number;
  recibidoCentimos?: number;
}

const hoyEnLima = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const hoy = () => hoyEnLima.format(new Date());

export function moverDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
}

export const enLima = (fecha: string, hora: string) => `${fecha}T${hora}:00-05:00`;

export async function cobroDePrueba(
  db: Pool,
  negocioId: string,
  {
    totalCentimos,
    creadoEn,
    mesa = 'Mesa 4',
    pagos = [{ medio: 'efectivo', montoCentimos: totalCentimos }],
  }: { totalCentimos: number; creadoEn: string; mesa?: string; pagos?: PagoDePrueba[] },
) {
  const turno = randomUUID();
  const cobro = randomUUID();
  const persona = randomUUID();
  await db.query(
    `INSERT INTO turnos_de_caja (id, negocio_id, apertura_por_id, abierto_en, fondo_centimos, cierre_por_id,
       cerrado_en, esperado_centimos, contado_centimos, diferencia_centimos, observacion, totales_por_medio)
     VALUES ($1, $2, $3, $4::timestamptz - interval '1 hour', 0, $3, $4::timestamptz + interval '1 hour',
       0, 0, 0, '', '{}')`,
    [turno, negocioId, persona, creadoEn],
  );
  const vuelto = pagos.reduce(
    (suma, { montoCentimos, recibidoCentimos = montoCentimos }) =>
      suma + recibidoCentimos - montoCentimos,
    0,
  );
  await db.query(
    `INSERT INTO cobros (id, negocio_id, turno_id, numero, mesa, cajero_id, cajero, total_centimos,
       vuelto_centimos, creado_en)
     VALUES ($1, $2, $3, (SELECT coalesce(max(numero), 0) + 1 FROM cobros WHERE negocio_id = $2), $4, $5,
       'Luis', $6, $7, $8)`,
    [cobro, negocioId, turno, mesa, persona, totalCentimos, vuelto, creadoEn],
  );
  for (const { medio, montoCentimos, recibidoCentimos = montoCentimos } of pagos)
    await db.query(
      'INSERT INTO pagos_de_cobro (negocio_id, cobro_id, medio, monto_centimos, recibido_centimos) VALUES ($1, $2, $3, $4, $5)',
      [negocioId, cobro, medio, montoCentimos, medio === 'efectivo' ? recibidoCentimos : null],
    );
  return cobro;
}
