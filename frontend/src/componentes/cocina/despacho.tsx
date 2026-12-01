import { IconoCheck, IconoDespacho, IconoDevolver } from '@/componentes/ui/iconos';
import type { ComandaDeCocina } from '@/lib/api';
import { horaDeCocina } from './estado-del-tablero';

interface Acciones {
  entregar: (id: string) => void;
  devolver: (comanda: ComandaDeCocina) => void;
}

export function Despacho({ listas, entregar, devolver }: Acciones & { listas: ComandaDeCocina[] }) {
  if (listas.length === 0)
    return (
      <p className="cocina-despacho-vacio px-4 py-8 text-center text-apoyo text-tinta-suave">
        <IconoDespacho className="mx-auto mb-2 size-6" />
        Aún no hay comandas listas.
      </p>
    );
  const unicos = new Set<string>();
  return (
    <ul className="space-y-2.5">
      {listas.map((comanda) => {
        const primera = !unicos.has(comanda.pedidoId);
        const unidades = comanda.lineas.reduce((total, { cantidad }) => total + cantidad, 0);
        unicos.add(comanda.pedidoId);
        return (
          <li
            key={comanda.id}
            className="cocina-despacho-fila rounded-2xl border border-linea bg-superficie p-3.5"
          >
            <div className="grid grid-cols-[2.75rem_1fr_auto] items-center gap-2">
              <span
                className="grid size-11 place-items-center rounded-lg bg-fondo font-display text-2xl tabular-nums"
                aria-hidden="true"
              >
                {comanda.numero}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lectura font-bold" title={comanda.mesa}>
                  {comanda.mesa}
                </p>
                <p className="text-nota text-tinta-suave">
                  {comanda.listaEn && horaDeCocina(comanda.listaEn)} · {unidades}{' '}
                  {unidades === 1 ? 'unidad' : 'unidades'}
                </p>
              </div>
              {comanda.estadoPedido !== 'entregado' && (
                <button
                  type="button"
                  aria-label={`Devolver la comanda ${comanda.numero}`}
                  title="Devolver a la cola"
                  className="grid size-11 place-items-center rounded-xl text-tinta-suave hover:bg-fondo"
                  onClick={() => devolver(comanda)}
                >
                  <IconoDevolver className="size-5" />
                </button>
              )}
            </div>
            {comanda.estadoPedido === 'entregado' && (
              <p className="mt-2 flex items-center gap-1.5 text-apoyo font-bold text-marca-texto">
                <IconoCheck className="size-4" /> Entregado
              </p>
            )}
            {comanda.estadoPedido === 'listo' && primera && (
              <button
                type="button"
                aria-label={`Entregar pedido ${comanda.numero}`}
                className="toque mt-2.5 min-h-11 w-full rounded-xl bg-marca px-4 text-apoyo font-bold text-sobre-marca"
                onClick={() => entregar(comanda.pedidoId)}
              >
                Entregar
              </button>
            )}
            {comanda.estadoPedido === 'en_preparacion' && (
              <p className="mt-2 text-apoyo font-semibold text-tinta-suave">
                Falta {comanda.faltan.join(', ')}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
