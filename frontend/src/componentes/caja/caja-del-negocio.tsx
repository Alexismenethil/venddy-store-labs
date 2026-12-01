'use client';

import { type ReactNode, useState } from 'react';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  type Arqueo,
  abrirTurno,
  anularPedido,
  type Cobro,
  type CuentaPorCobrar,
  cerrarTurno,
  cobrarCuenta,
  consultarNota,
  listarCobros,
  type NotaDeVenta as Nota,
  registrarMovimiento,
  retirarUnidades,
} from '@/lib/api-de-caja';
import { BarraDelTurno } from './barra-del-turno';
import { CobrosDelTurno } from './cobros-del-turno';
import { Cuentas } from './cuentas';
import { DetalleDeCuenta } from './detalle-de-cuenta';
import { type Correccion, EditarCuenta } from './editar-cuenta';
import { HojaDeCobro } from './hoja-de-cobro';
import { MovimientoDeCaja } from './movimiento-de-caja';
import { NotaDeVenta } from './nota-de-venta';
import { AbrirTurno, ArqueoConfirmado, CerrarTurno } from './turno-de-caja';
import { useCaja, usePantallaAncha } from './use-caja';
import { useOperacionDeCaja } from './use-operacion-de-caja';
import './caja.css';

type Hoja =
  | { tipo: 'movimiento' | 'cierre' | 'historial' }
  | { tipo: 'cobro'; cuenta: CuentaPorCobrar }
  | { tipo: 'correccion'; cambio: Correccion }
  | { tipo: 'nota'; nota: Nota; reimprimir: boolean }
  | { tipo: 'arqueo'; arqueo: Arqueo };

export function CajaDelNegocio({
  nombre,
  persona,
  navegacion,
  incrustada = false,
}: {
  nombre: string;
  persona: string;
  navegacion?: ReactNode;
  incrustada?: boolean;
}) {
  const { salir, subdominio } = useSesionDelPersonal();
  const Marco = incrustada ? 'div' : 'main';
  const { datos, aviso, leer, reflejarTurno } = useCaja();
  const [mesaId, seleccionarMesa] = useState<string | null>(null);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [cobros, setCobros] = useState<Cobro[] | null>(null);
  const { problema, setProblema, ocupado, operar } = useOperacionDeCaja(leer);
  const escritorio = usePantallaAncha();

  function abrir(vista: Hoja | null) {
    setProblema('');
    setHoja(vista);
  }

  function cerrarHoja() {
    if (!ocupado) abrir(null);
  }

  function historial() {
    setCobros(null);
    abrir({ tipo: 'historial' });
    void operar(
      (token) => listarCobros(subdominio, token),
      (resultado) => setCobros(resultado.cobros),
      false,
    );
  }

  const turno = datos?.turno ?? null;
  const cuenta = datos?.cuentas.find((porMesa) => porMesa.mesaId === mesaId) ?? null;
  const accionesDeCuenta = {
    cuenta,
    cobrar: () => {
      if (cuenta) abrir({ tipo: 'cobro', cuenta });
    },
    corregir: (cambio: Correccion) => abrir({ tipo: 'correccion', cambio }),
  };
  const opciones = { ocupado, problema };
  let dialogo: { titulo: string; contenido: ReactNode; clase?: string } | null = null;

  if (hoja?.tipo === 'cobro') {
    dialogo = {
      titulo: `Cobrar a ${hoja.cuenta.mesa}`,
      clase: 'sm:max-w-2xl',
      contenido: (
        <HojaDeCobro
          {...opciones}
          cuenta={hoja.cuenta}
          cobrar={(solicitud, clave) => {
            void operar(
              (token) => cobrarCuenta(subdominio, token, clave, solicitud),
              (nota) => {
                seleccionarMesa(null);
                abrir({ tipo: 'nota', nota, reimprimir: false });
              },
            );
          }}
        />
      ),
    };
  } else if (hoja?.tipo === 'correccion') {
    const { cambio } = hoja;
    dialogo = {
      titulo: cambio.tipo === 'anulacion' ? 'Anular pedido' : 'Quitar unidades',
      contenido: (
        <EditarCuenta
          {...opciones}
          cambio={cambio}
          confirmar={(motivo, cantidad) => {
            void operar(
              (token) =>
                cambio.tipo === 'anulacion'
                  ? anularPedido(subdominio, token, cambio.pedido.id, motivo)
                  : retirarUnidades(
                      subdominio,
                      token,
                      cambio.pedido.id,
                      cambio.linea.indice,
                      cantidad,
                      motivo,
                    ),
              () => abrir(null),
            );
          }}
        />
      ),
    };
  } else if (hoja?.tipo === 'movimiento') {
    dialogo = {
      titulo: 'Movimiento de caja',
      contenido: (
        <MovimientoDeCaja
          {...opciones}
          registrar={(movimiento) => {
            void operar(
              (token) => registrarMovimiento(subdominio, token, movimiento),
              () => abrir(null),
            );
          }}
        />
      ),
    };
  } else if (hoja?.tipo === 'cierre' && turno) {
    dialogo = {
      titulo: 'Cerrar turno',
      contenido: (
        <CerrarTurno
          {...opciones}
          turno={turno}
          alCerrar={(contado, observacion) => {
            void operar(
              (token) => cerrarTurno(subdominio, token, contado, observacion),
              (arqueo) => {
                reflejarTurno(null);
                seleccionarMesa(null);
                abrir({ tipo: 'arqueo', arqueo });
              },
            );
          }}
        />
      ),
    };
  } else if (hoja?.tipo === 'historial') {
    dialogo = {
      titulo: 'Cobros del turno',
      contenido: (
        <CobrosDelTurno
          {...opciones}
          cobros={cobros}
          reimprimir={(id) => {
            void operar(
              (token) => consultarNota(subdominio, token, id),
              (nota) => abrir({ tipo: 'nota', nota, reimprimir: true }),
              false,
            );
          }}
        />
      ),
    };
  } else if (hoja?.tipo === 'nota') {
    dialogo = {
      titulo: 'Nota de venta',
      contenido: (
        <NotaDeVenta
          nota={hoja.nota}
          negocio={nombre}
          cerrar={cerrarHoja}
          reimprimir={hoja.reimprimir}
        />
      ),
    };
  } else if (hoja?.tipo === 'arqueo') {
    dialogo = {
      titulo: 'Arqueo de caja',
      contenido: <ArqueoConfirmado arqueo={hoja.arqueo} cerrar={cerrarHoja} />,
    };
  } else if (!escritorio && turno && cuenta) {
    dialogo = {
      titulo: `Cuenta de ${cuenta.mesa}`,
      contenido: <DetalleDeCuenta {...accionesDeCuenta} compacto />,
    };
  }

  return (
    <Marco
      className={`caja-marco flex flex-col lg:overflow-hidden ${incrustada ? 'min-h-full lg:h-full' : 'min-h-dvh lg:h-dvh'}`}
    >
      <BarraDelTurno
        nombre={nombre}
        persona={persona}
        turno={turno}
        alMovimiento={() => abrir({ tipo: 'movimiento' })}
        alCierre={() => abrir({ tipo: 'cierre' })}
        alHistorial={historial}
        alSalir={
          incrustada
            ? undefined
            : () => {
                void salir().catch((e) => setProblema(mensajeDelPersonal(e)));
              }
        }
      />
      {navegacion && (
        <div className="shrink-0 border-b border-linea bg-superficie px-4 sm:px-8">
          <div className="mx-auto max-w-[88rem]">{navegacion}</div>
        </div>
      )}
      {aviso && (
        <div
          role="alert"
          className="mx-auto flex w-full max-w-[92rem] flex-wrap items-center justify-between gap-2 border-b border-linea px-4 py-2 text-apoyo sm:px-8"
        >
          <span>{aviso}</span>
          <button
            type="button"
            className="min-h-11 px-2 font-bold text-marca-texto underline"
            onClick={() => {
              void leer();
            }}
          >
            Actualizar caja
          </button>
        </div>
      )}
      {problema && !dialogo && turno && (
        <p role="alert" className="px-5 py-2 text-apoyo">
          {problema}
        </p>
      )}
      {!datos && (
        <div
          role="status"
          className="mx-auto mt-6 h-48 w-[min(90%,37rem)] animate-pulse rounded-3xl border border-linea bg-superficie p-5 motion-reduce:animate-none"
        >
          Cargando caja…
        </div>
      )}
      {datos && !turno && (
        <div className="overflow-y-auto px-4">
          <AbrirTurno
            {...opciones}
            alAbrir={(fondo) => {
              void operar((token) => abrirTurno(subdominio, token, fondo), reflejarTurno);
            }}
          />
        </div>
      )}
      {turno && datos && (
        <div className="mx-auto grid w-full min-h-0 max-w-[92rem] flex-1 lg:grid-cols-[23rem_minmax(0,1fr)] xl:grid-cols-[27rem_minmax(0,1fr)]">
          <Cuentas cuentas={datos.cuentas} seleccionada={mesaId} elegir={seleccionarMesa} />
          {escritorio && (
            <div className="caja-detalle min-h-0 overflow-y-auto px-6 py-5 xl:px-10">
              <DetalleDeCuenta {...accionesDeCuenta} />
            </div>
          )}
        </div>
      )}
      {dialogo && (
        <HojaDelPersonal
          key={dialogo.titulo}
          titulo={dialogo.titulo}
          clase={dialogo.clase}
          alCerrar={() => {
            if (hoja) cerrarHoja();
            else seleccionarMesa(null);
          }}
        >
          {dialogo.contenido}
        </HojaDelPersonal>
      )}
    </Marco>
  );
}
