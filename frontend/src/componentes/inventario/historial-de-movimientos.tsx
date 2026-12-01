'use client';

import { useCallback, useEffect, useState } from 'react';
import { botonSimple } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  consultarMovimientos,
  type ExistenciaControlada,
  type MovimientoDeExistencia,
} from '@/lib/api-de-inventario';

const rotulos = {
  conteo: 'Conteo',
  entrada: 'Entrada',
  merma: 'Merma',
  reserva: 'Reserva',
  devolucion: 'Devolución',
};
const hora = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Lima',
});

export function HistorialDeMovimientos({
  existencia,
  cerrar,
}: {
  existencia: ExistenciaControlada;
  cerrar: () => void;
}) {
  const { ejecutar, subdominio } = useSesionDelPersonal();
  const [movimientos, setMovimientos] = useState<MovimientoDeExistencia[]>([]);
  const [antes, setAntes] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const id = existencia.id;

  const cargar = useCallback(
    async (cursor?: string) => {
      setCargando(true);
      setAviso('');
      try {
        const pagina = await ejecutar((token) =>
          consultarMovimientos(subdominio, token, id, cursor),
        );
        setMovimientos((actuales) =>
          cursor ? [...actuales, ...pagina.movimientos] : pagina.movimientos,
        );
        setAntes(pagina.antes);
      } catch (e) {
        setAviso(mensajeDelPersonal(e));
      } finally {
        setCargando(false);
      }
    },
    [ejecutar, subdominio, id],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <HojaDelPersonal titulo="Historial de stock" alCerrar={cerrar}>
      <p className="mb-4 text-sm font-semibold text-marca-texto">
        {existencia.nombre} · {existencia.cantidad} disponibles
      </p>
      {aviso && (
        <p role="alert">
          {aviso}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => {
              void cargar(antes ?? undefined);
            }}
          >
            Reintentar
          </button>
        </p>
      )}
      {cargando && (
        <p role="status" className="text-apoyo text-tinta-suave">
          Cargando movimientos…
        </p>
      )}
      {!cargando && movimientos.length === 0 && !aviso && (
        <p className="text-tinta-suave">Este artículo aún no tiene movimientos.</p>
      )}
      <ol className="divide-y divide-linea">
        {movimientos.map(({ id, tipo, cantidad, nota, autor, pedidoNumero, creadoEn }) => (
          <li key={id} className="flex items-start justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="font-semibold">{rotulos[tipo]}</p>
              <p className="text-nota text-tinta-suave">
                {autor ? `${autor} · ` : ''}
                <time dateTime={creadoEn}>{hora.format(new Date(creadoEn))}</time>
              </p>
              {pedidoNumero !== null && (
                <p className="mt-1 text-nota font-semibold text-marca-texto">
                  Pedido N.º {pedidoNumero}
                </p>
              )}
              {nota && <p className="mt-1 wrap-anywhere text-apoyo">{nota}</p>}
            </div>
            <span
              className={`rounded-full px-3 py-1 font-semibold tabular-nums ${cantidad > 0 ? 'bg-marca text-sobre-marca' : 'bg-fondo text-tinta'}`}
            >
              {cantidad > 0 ? `+${cantidad}` : cantidad}
            </span>
          </li>
        ))}
      </ol>
      {antes && (
        <button
          type="button"
          className={botonSimple}
          disabled={cargando}
          onClick={() => {
            void cargar(antes);
          }}
        >
          Ver más
        </button>
      )}
    </HojaDelPersonal>
  );
}
