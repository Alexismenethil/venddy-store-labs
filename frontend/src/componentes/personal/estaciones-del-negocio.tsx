'use client';

import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { IconoMas } from '@/componentes/ui/iconos';
import {
  type CambioDeEstacion,
  cambiarEstacion,
  crearEstacion,
  type Estacion,
  type EstacionesDelNegocio,
  listarEstaciones,
  listarPersonal,
  type PersonaDelNegocio,
} from '@/lib/api';
import { botonMarca, botonSimple, campo, panel } from './estilos';
import { HojaDelPersonal } from './hoja-del-personal';
import { mensajeDelPersonal, useSesionDelPersonal } from './sesion-del-personal';
import { TarjetaDeEstacion } from './tarjeta-de-estacion';

export function EstacionesDelNegocioVista() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [datos, setDatos] = useState<EstacionesDelNegocio | null>(null);
  const [personas, setPersonas] = useState<PersonaDelNegocio[]>([]);
  const [problema, setProblema] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [editando, setEditando] = useState<Estacion | 'nueva' | null>(null);

  const leer = useCallback(async () => {
    try {
      const [configuracion, personal] = await ejecutar((token) =>
        Promise.all([listarEstaciones(subdominio, token), listarPersonal(subdominio, token)]),
      );
      setDatos(configuracion);
      setPersonas(personal.filter(({ rol, activo }) => rol === 'preparacion' && activo));
      setProblema('');
    } catch (error) {
      setProblema(mensajeDelPersonal(error));
    }
  }, [ejecutar, subdominio]);

  useEffect(() => {
    void leer();
  }, [leer]);

  async function aplicar(id: string, cambio: CambioDeEstacion) {
    setOcupado(true);
    setProblema('');
    try {
      setDatos(await ejecutar((token) => cambiarEstacion(subdominio, token, id, cambio)));
      setEditando(null);
    } catch (error) {
      setProblema(mensajeDelPersonal(error));
    } finally {
      setOcupado(false);
    }
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nombre = String(new FormData(e.currentTarget).get('nombre') ?? '').trim();
    if (!nombre || !editando) return;
    if (editando !== 'nueva') {
      await aplicar(editando.id, { nombre });
      return;
    }
    setOcupado(true);
    setProblema('');
    try {
      const creada = await ejecutar((token) => crearEstacion(subdominio, token, nombre));
      setDatos((anterior) =>
        anterior ? { ...anterior, estaciones: [...anterior.estaciones, creada] } : anterior,
      );
      setEditando(null);
    } catch (error) {
      setProblema(mensajeDelPersonal(error));
    } finally {
      setOcupado(false);
    }
  }

  const secciones = datos?.secciones ?? [];
  const estaciones = datos?.estaciones ?? [];
  const activas = estaciones.filter(({ activa }) => activa);

  return (
    <section aria-labelledby="titulo-estaciones">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="titulo-estaciones" className="font-display text-4xl">
            Estaciones
          </h2>
          <p className="mt-1 text-apoyo text-tinta-suave">
            Organiza quién prepara cada sección de la carta.
          </p>
        </div>
        <button
          type="button"
          className={botonMarca}
          onClick={() => {
            setProblema('');
            setEditando('nueva');
          }}
        >
          <IconoMas className="size-4" />
          Nueva estación
        </button>
      </header>
      {problema && !editando && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-linea bg-superficie p-3 text-apoyo"
        >
          {problema}
        </p>
      )}
      {!datos && (
        <p role="status" className="text-tinta-suave">
          {problema ? (
            <button
              type="button"
              onClick={() => {
                void leer();
              }}
              className={botonSimple}
            >
              Reintentar
            </button>
          ) : (
            'Cargando estaciones…'
          )}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {estaciones.map((estacion) => (
          <TarjetaDeEstacion
            key={estacion.id}
            estacion={estacion}
            personas={personas}
            ocupado={ocupado}
            secciones={secciones.filter((s) => s.estacionId === estacion.id)}
            cambiar={(cambio) => {
              void aplicar(estacion.id, cambio);
            }}
            editar={() => {
              setProblema('');
              setEditando(estacion);
            }}
          />
        ))}
      </div>
      {datos && (
        <div className={`${panel} mt-7 p-5 sm:p-7`}>
          <h3 className="font-display text-2xl">Secciones de la carta</h3>
          <ul className="mt-3 divide-y divide-linea">
            {secciones.map(({ id, nombre, estacionId }) => (
              <li
                key={id}
                className="grid grid-cols-[1fr_minmax(8rem,13rem)] items-center gap-3 py-2"
              >
                <span className="text-apoyo font-semibold">{nombre}</span>
                <select
                  aria-label={`Estación para ${nombre}`}
                  className={campo}
                  disabled={ocupado}
                  value={estacionId ?? ''}
                  onChange={(e) => {
                    void aplicar(e.target.value, { seccionIds: [id] });
                  }}
                >
                  {!estacionId && (
                    <option value="" disabled>
                      {activas.find(({ principal }) => principal)?.nombre ?? 'Sin asignar'} por
                      defecto
                    </option>
                  )}
                  {activas.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
      )}
      {editando && (
        <HojaDelPersonal
          titulo={editando === 'nueva' ? 'Nueva estación' : 'Editar estación'}
          alCerrar={() => setEditando(null)}
        >
          <form className="space-y-4" onSubmit={guardar}>
            <label className="block space-y-2 text-apoyo font-semibold">
              <span>Nombre de la estación</span>
              <input
                name="nombre"
                maxLength={60}
                required
                defaultValue={editando === 'nueva' ? '' : editando.nombre}
                className={campo}
              />
            </label>
            {problema && (
              <p role="alert" className="text-apoyo">
                {problema}
              </p>
            )}
            <button className={botonMarca} disabled={ocupado} type="submit">
              {ocupado ? 'Guardando…' : 'Guardar estación'}
            </button>
          </form>
        </HojaDelPersonal>
      )}
    </section>
  );
}
