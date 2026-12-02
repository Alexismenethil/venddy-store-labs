import { botonMarca, botonSimple } from '@/componentes/personal/estilos';
import { IconoBolsa, IconoCaja, IconoMoneda } from '@/componentes/ui/iconos';
import type { CuentaPorCobrar } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';
import type { Correccion } from './editar-cuenta';

type Pedido = CuentaPorCobrar['pedidos'][number];
const ESTADO: Record<Pedido['estado'], string> = {
  recibido: 'Recibido',
  en_preparacion: 'En preparación',
  listo: 'Listo',
  entregado: 'Entregado',
  anulado: 'Anulado',
};

export function DetalleDeCuenta({
  cuenta,
  cobrar,
  corregir,
  compacto = false,
}: {
  cuenta: CuentaPorCobrar | null;
  cobrar: () => void;
  corregir: (cambio: Correccion) => void;
  compacto?: boolean;
}) {
  if (!cuenta)
    return (
      <div className="grid min-h-64 place-content-center justify-items-center px-5 text-center">
        <IconoCaja className="mb-4 size-11 text-marca-texto" />
        <h2 className="font-display text-4xl leading-tight">Detalle de cuenta</h2>
        <p className="mt-2 text-apoyo text-tinta-suave">
          Selecciona una mesa para revisar sus pedidos.
        </p>
      </div>
    );
  return (
    <section className="flex min-h-0 flex-col">
      {!compacto && (
        <header className="mb-5">
          <h2 className="font-display text-4xl">{cuenta.mesa}</h2>
        </header>
      )}
      <ul className="space-y-4">
        {cuenta.pedidos.map((pedido) => (
          <li
            key={pedido.id}
            className="rounded-[1.35rem] border border-linea bg-superficie px-4 py-4 shadow-suave sm:px-5"
          >
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-2xl leading-tight">Pedido N.º {pedido.numero}</h3>
                {(pedido.cliente.nombre || pedido.consumo === 'llevar') && (
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-apoyo">
                    {pedido.cliente.nombre && (
                      <span className="font-semibold text-tinta">{pedido.cliente.nombre}</span>
                    )}
                    {pedido.consumo === 'llevar' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-acento/15 px-2.5 py-0.5 text-nota font-bold text-tinta">
                        <IconoBolsa className="size-3.5" />
                        Para llevar
                      </span>
                    )}
                  </p>
                )}
              </div>
              <p className="rounded-full bg-fondo px-3 py-1 text-nota font-bold text-marca-texto">
                {ESTADO[pedido.estado]}
              </p>
            </header>
            <ul className="my-3 divide-y divide-linea border-y border-linea">
              {pedido.lineas.map((linea) => (
                <li
                  key={linea.indice}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2.5"
                >
                  <div>
                    <p className="text-lectura font-bold">
                      {linea.cantidad}× {linea.producto}
                    </p>
                    <p className="text-nota text-tinta-suave">
                      {linea.tamano} · {soles(linea.subtotalCentimos)}
                    </p>
                    {linea.sabores.length > 0 && (
                      <p className="text-nota text-marca-texto">
                        {linea.sabores.map(({ nombre }) => nombre).join(' · ')}
                      </p>
                    )}
                    {linea.toppings.length > 0 && (
                      <p className="text-nota text-tinta-suave">
                        {linea.toppings.map(({ nombre }) => nombre).join(' · ')}
                      </p>
                    )}
                    {linea.nota && (
                      <p className="mt-1 border-l-2 border-acento pl-2 text-nota italic text-tinta-suave">
                        «{linea.nota}»
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className={botonSimple}
                    aria-label={`Quitar unidades de ${linea.producto}`}
                    onClick={() => corregir({ tipo: 'retiro', pedido, linea })}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
            <footer className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                className={botonSimple}
                aria-label={`Anular pedido ${pedido.numero}`}
                onClick={() => corregir({ tipo: 'anulacion', pedido })}
              >
                Anular pedido
              </button>
              <p className="text-apoyo font-bold tabular-nums">{soles(pedido.totalCentimos)}</p>
            </footer>
          </li>
        ))}
      </ul>
      <div className="caja-total sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-linea bg-superficie p-4 shadow-media">
        <div>
          <p className="rotulo text-tinta-suave">Total de la cuenta</p>
          <p className="font-display text-total tabular-nums">{soles(cuenta.totalCentimos)}</p>
        </div>
        <button type="button" className={`${botonMarca} min-w-28`} onClick={cobrar}>
          <IconoMoneda className="size-4.5" />
          Cobrar
        </button>
      </div>
    </section>
  );
}
