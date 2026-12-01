import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { hora, horaPico } from './formato';
import { Variacion } from './piezas';

export function Indicadores({ reporte }: { reporte: ReporteDeVentas }) {
  const { resumen, referencia } = reporte;
  const pico = horaPico(reporte.porHora);
  const items = [
    {
      nombre: 'Comprobantes',
      valor: String(resumen.comprobantes),
      variacion: referencia.variaciones.comprobantes,
      detalle: referencia.comprobantes > 0 ? `vs. ${referencia.comprobantes}` : 'Sin referencia',
    },
    {
      nombre: 'Ticket promedio',
      valor: soles(resumen.ticketPromedioCentimos),
      variacion: referencia.variaciones.ticketPromedio,
      detalle:
        referencia.ticketPromedioCentimos > 0
          ? `vs. ${soles(referencia.ticketPromedioCentimos)}`
          : 'Sin referencia',
    },
    {
      nombre: 'Unidades',
      valor: String(resumen.unidades),
      variacion: null,
      detalle: `${(resumen.unidades / Math.max(1, resumen.comprobantes)).toFixed(1)} por comprobante`,
    },
    {
      nombre: 'Hora pico',
      valor: pico ? hora(pico.hora) : '—',
      variacion: null,
      detalle: pico ? `${soles(pico.ventasCentimos)} en esa hora` : 'Sin ventas',
    },
  ];
  return (
    <dl className="grid grid-cols-2 border-t border-linea lg:grid-cols-4">
      {items.map((item, i) => (
        <div
          key={item.nombre}
          className={`min-w-0 px-5 py-4 sm:px-7 sm:py-5 ${i % 2 ? 'border-l border-linea' : ''} ${i > 1 ? 'border-t border-linea lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
        >
          <dt className="text-nota text-tinta-suave">{item.nombre}</dt>
          <dd className="mt-1 font-display text-tema lining-nums tabular-nums">{item.valor}</dd>
          <dd>
            <Variacion className="mt-1.5" valor={item.variacion} detalle={item.detalle} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
