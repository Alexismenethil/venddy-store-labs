'use client';

import { useEffect, useState } from 'react';
import { panel } from '@/componentes/personal/estilos';
import { useSesionDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { consultarReporte, type ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { fechaDeHoy, moverDias } from './fechas';
import { GraficoDeVentas, serieDelReporte } from './grafico-de-ventas';

export function TendenciaReciente() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [reporte, setReporte] = useState<ReporteDeVentas | null>(null);

  useEffect(() => {
    let vivo = true;
    const hoy = fechaDeHoy();
    ejecutar((token) =>
      consultarReporte(subdominio, token, { desde: moverDias(hoy, -13), hasta: hoy }),
    )
      .then((datos) => vivo && setReporte(datos))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [ejecutar, subdominio]);

  if (!reporte || reporte.resumen.ventasCentimos === 0) return null;
  return (
    <section aria-labelledby="tendencia-reciente" className={`${panel} p-5 sm:p-7`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="tendencia-reciente" className="font-display text-2xl">
          Últimos 14 días
        </h3>
        <p className="text-apoyo text-tinta-suave">
          {soles(reporte.resumen.ventasCentimos)} en {reporte.resumen.comprobantes}{' '}
          {reporte.resumen.comprobantes === 1 ? 'comprobante' : 'comprobantes'}
        </p>
      </div>
      <GraficoDeVentas {...serieDelReporte(reporte)} />
    </section>
  );
}
