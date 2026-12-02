import Image from 'next/image';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { panel } from '@/componentes/personal/estilos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { unirClases } from '@/lib/clases';
import { soles } from '@/lib/montos';
import { Encabezado } from './piezas';

export function ProductosVendidos({
  productos,
  limite = 10,
  titulo = 'Productos más vendidos',
}: {
  productos: ReporteDeVentas['productos'];
  limite?: number;
  titulo?: string;
}) {
  const maximo = Math.max(1, productos[0]?.importeCentimos ?? 0);
  return (
    <section aria-labelledby="titulo-productos" className={`${panel} min-w-0 p-5 sm:p-7`}>
      <Encabezado id="titulo-productos" titulo={titulo} detalle="Por importe cobrado" />
      <ol className="mt-5 grid gap-3.5">
        {productos.slice(0, limite).map((producto, i) => (
          <li
            key={producto.productoId}
            className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3.5"
          >
            <span className="relative size-12">
              {producto.foto ? (
                <Image
                  src={producto.foto}
                  alt={producto.nombre}
                  width={96}
                  height={96}
                  className="size-12 rounded-2xl object-cover shadow-suave"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-2xl bg-marca font-display text-xl text-sobre-marca"
                >
                  {inicial(producto.nombre)}
                </span>
              )}
              <span
                className={unirClases(
                  'absolute -top-1.5 -left-1.5 grid size-5.5 place-items-center rounded-full border-2 border-superficie text-menudo font-bold tabular-nums',
                  i === 0 ? 'bg-acento text-sobre-acento' : 'bg-tinta text-fondo',
                )}
              >
                {i + 1}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-apoyo font-semibold">{producto.nombre}</span>
              <span
                aria-hidden="true"
                className="mt-2 block h-2 overflow-hidden rounded-full bg-fondo"
              >
                <span
                  className="reporte-barra block h-full rounded-full bg-marca"
                  style={{ width: `${Math.max(4, (producto.importeCentimos / maximo) * 100)}%` }}
                />
              </span>
            </span>
            <span className="text-right">
              <span className="block text-apoyo font-semibold tabular-nums">
                {soles(producto.importeCentimos)}
              </span>
              <span className="block text-nota text-tinta-suave tabular-nums">
                {producto.unidades} {producto.unidades === 1 ? 'unidad' : 'unidades'}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
