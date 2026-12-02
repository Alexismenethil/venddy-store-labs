import type { CSSProperties } from 'react';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { diasDe, type Eleccion, fechaDeHoy, mesDe, nombreCorto, nombreDelDia } from './fechas';
import { Variacion } from './piezas';

function etiquetaDe(reporte: ReporteDeVentas, eleccion: Eleccion) {
  if (reporte.desde === reporte.hasta)
    return reporte.desde === fechaDeHoy()
      ? 'Ventas de hoy'
      : `Ventas del ${nombreDelDia(reporte.desde)}`;
  if (eleccion === 'semana') return 'Ventas de la semana';
  if (eleccion === 'mes') return `Ventas de ${mesDe(reporte.desde).split(' ')[0]?.toLowerCase()}`;
  if (eleccion === 'anio') return `Ventas de ${reporte.desde.slice(0, 4)}`;
  return `Ventas de ${diasDe(reporte)} días`;
}

export function CifraPrincipal({
  reporte,
  eleccion,
}: {
  reporte: ReporteDeVentas;
  eleccion: Eleccion;
}) {
  const { resumen, referencia, anulados } = reporte;
  const ventas = soles(resumen.ventasCentimos);
  const contra = nombreCorto(referencia);
  return (
    <div className="reporte-cifra-caja min-w-0">
      <p className="rotulo text-marca-texto">{etiquetaDe(reporte, eleccion)}</p>
      <p
        className="reporte-cifra mt-3 font-display"
        style={{ '--cifras': ventas.length } as CSSProperties}
      >
        {ventas}
      </p>
      <Variacion
        className="mt-4"
        valor={referencia.variaciones.ventas}
        detalle={
          referencia.variaciones.ventas === null ? (
            `No hubo ventas para comparar · ${contra}`
          ) : (
            <>
              <span className="font-semibold text-tinta">
                vs. {soles(referencia.ventasCentimos)}
              </span>{' '}
              · {contra}
            </>
          )
        }
      />
      {anulados.pedidos > 0 && (
        <p className="mt-3 text-nota text-tinta-suave">
          {anulados.pedidos} {anulados.pedidos === 1 ? 'pedido anulado' : 'pedidos anulados'} por{' '}
          {soles(anulados.totalCentimos)}, fuera de las ventas.
        </p>
      )}
    </div>
  );
}
