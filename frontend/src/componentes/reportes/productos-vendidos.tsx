import { panel } from '@/componentes/personal/estilos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { BarraDeParte, Encabezado } from './piezas';

export function ProductosVendidos({ productos }: { productos: ReporteDeVentas['productos'] }) {
  const maximo = Math.max(1, productos[0]?.importeCentimos ?? 0);
  return (
    <section aria-labelledby="titulo-productos" className={`${panel} min-w-0 p-5 sm:p-7`}>
      <Encabezado
        id="titulo-productos"
        titulo="Productos más vendidos"
        detalle="Por importe cobrado"
      />
      <ol className="mt-5 grid gap-4">
        {productos.map((producto, i) => (
          <li
            key={producto.productoId}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-3"
          >
            <span
              className={`grid size-6 place-items-center rounded-full text-nota font-bold tabular-nums ${i === 0 ? 'bg-marca text-sobre-marca' : 'bg-fondo text-tinta-suave'}`}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-apoyo font-semibold">{producto.nombre}</span>
              <BarraDeParte parte={producto.importeCentimos / maximo} />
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
