'use client';

import { useEffect, useState } from 'react';
import { botonMarca, botonSimple, campo, panel } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import {
  type CambioDeNegocio,
  cambiarNegocio,
  listarNegocios,
  type NegocioDePlataforma,
  type NegociosDeLaPlataforma as RegistroDeNegocios,
} from '@/lib/api-de-plataforma';
import { AltaDeNegocio } from './alta-de-negocio';
import { useSesionDePlataforma } from './sesion-de-plataforma';
import { fechaDeHoy, mesSiguiente, textoDeVigencia } from './vigencia';

const cifras = [
  ['activos', 'Activos'],
  ['porCobrar', 'Por cobrar'],
  ['suspendidos', 'Suspendidos'],
] as const;

function conNegocio(
  datos: RegistroDeNegocios,
  actualizado: NegocioDePlataforma,
): RegistroDeNegocios {
  const negocios = [...datos.negocios.filter(({ id }) => id !== actualizado.id), actualizado].sort(
    (a, b) =>
      a.estado.localeCompare(b.estado) ||
      a.pagadoHasta.localeCompare(b.pagadoHasta) ||
      a.nombre.localeCompare(b.nombre, 'es-PE'),
  );
  const activos = negocios.filter(({ estado }) => estado === 'activo');
  return {
    resumen: {
      activos: activos.length,
      porCobrar: activos.filter(({ vigencia }) => vigencia !== 'al-dia').length,
      suspendidos: negocios.length - activos.length,
    },
    negocios,
  };
}

const sinTildes = (valor: string) => valor.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface FilaProps {
  negocio: NegocioDePlataforma;
  hoy: string;
  pendiente: boolean;
  alCambiar: (cambio: CambioDeNegocio) => void;
  alSuspender: () => void;
}

function FilaDeNegocio({ negocio, hoy, pendiente, alCambiar, alSuspender }: FilaProps) {
  const activo = negocio.estado === 'activo';
  return (
    <li className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="font-display text-2xl">{negocio.nombre}</h2>
        <p className="mt-1 break-all text-apoyo text-tinta-suave">
          {negocio.subdominio} · {negocio.tipo === 'cafeteria' ? 'Cafetería' : 'Restaurante'}
        </p>
        {negocio.correoDelDueno && (
          <p className="mt-0.5 break-all text-nota text-tinta-suave">
            Se registró solo · {negocio.correoDelDueno}
          </p>
        )}
      </div>
      <div className="shrink-0 text-apoyo text-tinta-suave">
        <p className="font-medium">{activo ? 'Activo' : 'Suspendido'}</p>
        <p className={negocio.pagadoHasta < hoy ? 'text-marca-texto' : undefined}>
          {textoDeVigencia(negocio, hoy)}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <button
          type="button"
          className={botonSimple}
          disabled={pendiente}
          onClick={() => {
            const desde = negocio.pagadoHasta > hoy ? negocio.pagadoHasta : hoy;
            alCambiar({ pagadoHasta: mesSiguiente(desde) });
          }}
        >
          Registrar mes pagado
        </button>
        <button
          type="button"
          className={botonSimple}
          disabled={pendiente}
          onClick={activo ? alSuspender : () => alCambiar({ estado: 'activo' })}
        >
          {activo ? 'Suspender' : 'Reactivar'}
        </button>
      </div>
    </li>
  );
}

export function NegociosDeLaPlataforma() {
  const { estado, ejecutar, salir } = useSesionDePlataforma();
  const [datos, setDatos] = useState<RegistroDeNegocios>();
  const [errorDeCarga, setErrorDeCarga] = useState(false);
  const [error, setError] = useState('');
  const [buscar, setBuscar] = useState('');
  const [pendiente, setPendiente] = useState(false);
  const [confirmacion, setConfirmacion] = useState<NegocioDePlataforma | null>(null);
  const [altaAbierta, setAltaAbierta] = useState(false);
  const hoy = fechaDeHoy();

  useEffect(() => {
    if (datos || errorDeCarga) return;
    let visible = true;
    ejecutar(listarNegocios)
      .then((resultado) => {
        if (visible) setDatos(resultado);
      })
      .catch(() => {
        if (visible) setErrorDeCarga(true);
      });
    return () => {
      visible = false;
    };
  }, [datos, ejecutar, errorDeCarga]);

  async function aplicar(id: string, cambio: CambioDeNegocio) {
    setError('');
    setPendiente(true);
    try {
      const negocio = await ejecutar((token) => cambiarNegocio(token, id, cambio));
      setDatos((anterior) => anterior && conNegocio(anterior, negocio));
      setConfirmacion(null);
    } catch (error) {
      setError(mensajeDelPersonal(error));
    } finally {
      setPendiente(false);
    }
  }

  async function cerrarSesion() {
    setError('');
    setPendiente(true);
    try {
      await salir();
    } catch (error) {
      setError(mensajeDelPersonal(error));
    } finally {
      setPendiente(false);
    }
  }

  const consulta = sinTildes(buscar.trim());
  const visibles = datos?.negocios.filter(
    ({ nombre, subdominio }) =>
      sinTildes(nombre).includes(consulta) || subdominio.includes(consulta),
  );

  return (
    <main className="resplandor min-h-dvh px-margen pb-12 pt-8 sm:pt-14">
      <div className="mx-auto grid w-full max-w-6xl gap-8">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="rotulo text-marca-texto">Venddy Store · Plataforma</p>
            <h1 className="mt-3 font-display text-5xl leading-tight sm:text-6xl">Negocios</h1>
            <span aria-hidden="true" className="filete mt-4 block w-24" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {estado.fase === 'panel' && (
              <p className="text-apoyo text-tinta-suave">{estado.sesion.operador.nombre}</p>
            )}
            <button
              type="button"
              className={botonSimple}
              disabled={pendiente}
              onClick={() => void cerrarSesion()}
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {error && !confirmacion && (
          <p role="alert" className="text-marca-texto">
            {error}
          </p>
        )}
        {errorDeCarga ? (
          <div className={`${panel} grid justify-items-start gap-3 p-5`}>
            <p role="alert">No pudimos cargar los negocios.</p>
            <button type="button" className={botonSimple} onClick={() => setErrorDeCarga(false)}>
              Reintentar
            </button>
          </div>
        ) : !datos ? (
          <p role="status">Cargando negocios…</p>
        ) : (
          <>
            <dl
              className={`${panel} grid grid-cols-3 divide-x divide-linea p-3 sm:p-5`}
              aria-label="Resumen de negocios"
            >
              {cifras.map(([clave, texto]) => (
                <div key={clave} className="px-2 py-2 text-center sm:px-5">
                  <dt className="text-nota text-tinta-suave">{texto}</dt>
                  <dd className="font-display text-3xl sm:text-4xl">{datos.resumen[clave]}</dd>
                </div>
              ))}
            </dl>
            <section
              className={`${panel} min-w-0 px-5 py-5 sm:px-7`}
              aria-label="Lista de negocios"
            >
              <label className="grid gap-2 text-apoyo font-medium sm:max-w-sm">
                Buscar por nombre o subdominio
                <input
                  type="search"
                  className={campo}
                  value={buscar}
                  onChange={(evento) => setBuscar(evento.target.value)}
                />
              </label>
              <button
                type="button"
                className={`${botonMarca} mt-4`}
                disabled={pendiente}
                onClick={() => setAltaAbierta(true)}
              >
                Nuevo negocio
              </button>
              {visibles?.length ? (
                <ul className="mt-4 divide-y divide-linea border-y border-linea">
                  {visibles.map((negocio) => (
                    <FilaDeNegocio
                      key={negocio.id}
                      negocio={negocio}
                      hoy={hoy}
                      pendiente={pendiente}
                      alCambiar={(cambio) => void aplicar(negocio.id, cambio)}
                      alSuspender={() => {
                        setError('');
                        setConfirmacion(negocio);
                      }}
                    />
                  ))}
                </ul>
              ) : (
                <p className="py-6 text-tinta-suave">
                  {consulta ? 'No hay coincidencias.' : 'Aún no hay negocios.'}
                </p>
              )}
            </section>
          </>
        )}
      </div>
      {altaAbierta && (
        <AltaDeNegocio
          alCrear={(negocio) => setDatos((anterior) => anterior && conNegocio(anterior, negocio))}
          alCerrar={() => setAltaAbierta(false)}
        />
      )}
      {confirmacion && (
        <HojaDelPersonal
          titulo={`Suspender ${confirmacion.nombre}`}
          alCerrar={() => {
            if (!pendiente) {
              setError('');
              setConfirmacion(null);
            }
          }}
        >
          <p>La carta y el panel dejarán de estar disponibles y el personal perderá su sesión.</p>
          {error && (
            <p role="alert" className="mt-4 text-marca-texto">
              {error}
            </p>
          )}
          <button
            className={`${botonMarca} mt-5`}
            type="button"
            disabled={pendiente}
            onClick={() => void aplicar(confirmacion.id, { estado: 'suspendido' })}
          >
            Confirmar suspensión
          </button>
        </HojaDelPersonal>
      )}
    </main>
  );
}
