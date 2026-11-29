'use client';

import { type FormEvent, useEffect, useEffectEvent, useState } from 'react';
import { IconoMas, IconoMesa } from '@/componentes/ui/iconos';
import {
  cambiarMesa,
  crearMesa,
  listarMesas,
  type MesaConToken,
  type MesaDelNegocio,
  regenerarCodigoMesa,
} from '@/lib/api';
import { CodigoQr } from './codigo-qr';
import { botonMarca, botonSimple, campo, panel } from './estilos';
import { HojaDelPersonal } from './hoja-del-personal';
import { mensajeDelPersonal, useSesionDelPersonal } from './sesion-del-personal';

type Edicion = { tipo: 'crear' } | { tipo: 'editar' | 'regenerar'; mesa: MesaDelNegocio };

export function MesasDelNegocio({ nombre }: { nombre: string }) {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [mesas, setMesas] = useState<MesaDelNegocio[] | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [qr, setQr] = useState<MesaConToken | null>(null);
  const [aviso, setAviso] = useState('');
  const [version, actualizar] = useState(0);
  const cargar = useEffectEvent(() => ejecutar((token) => listarMesas(subdominio, token)));

  // biome-ignore lint/correctness/useExhaustiveDependencies: La lista se vuelve a leer tras guardar una mesa o al reintentar.
  useEffect(() => {
    let activa = true;
    void cargar()
      .then((datos) => {
        if (activa) setMesas(datos);
      })
      .catch((e) => {
        if (activa) setAviso(mensajeDelPersonal(e));
      });
    return () => {
      activa = false;
    };
  }, [version]);

  function editar(siguiente: Edicion) {
    setAviso('');
    setEdicion(siguiente);
  }

  return (
    <section aria-labelledby="seccion-mesas">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="rotulo text-marca-texto">Salón</p>
          <h2 id="seccion-mesas" className="mt-1 font-display text-4xl">
            Mesas
          </h2>
          <p className="mt-2 text-apoyo text-tinta-suave">
            Gestiona las mesas y sus códigos para pedir.
          </p>
        </div>
        <button type="button" className={botonMarca} onClick={() => editar({ tipo: 'crear' })}>
          <IconoMas className="size-4" /> Nueva mesa
        </button>
      </header>
      {aviso && (
        <p role="status" className="mb-4 text-apoyo font-semibold text-marca-texto">
          {aviso}
        </p>
      )}
      {!mesas && !aviso && <p role="status">Cargando las mesas…</p>}
      {!mesas && aviso && (
        <button type="button" className={botonSimple} onClick={() => actualizar(version + 1)}>
          Reintentar
        </button>
      )}
      {mesas?.length === 0 && (
        <p className={`${panel} p-6 text-tinta-suave`}>
          Crea una mesa para generar su primer código QR.
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {mesas?.map((mesa) => (
          <li key={mesa.id} className={`${panel} flex min-w-0 flex-col p-5`}>
            <div className="flex items-start justify-between gap-2">
              <span className="grid size-11 place-items-center rounded-2xl bg-fondo text-marca-texto">
                <IconoMesa className="size-5" />
              </span>
              <span className="rounded-full border border-linea px-3 py-1 text-nota font-semibold text-tinta-suave">
                {mesa.activa ? 'Activa' : 'Desactivada'}
              </span>
            </div>
            <h3 className="mt-4 mb-5 break-words font-display text-2xl">{mesa.nombre}</h3>
            <div className="mt-auto flex flex-wrap gap-2">
              <button
                type="button"
                className={botonSimple}
                aria-label={`Editar ${mesa.nombre}`}
                onClick={() => editar({ tipo: 'editar', mesa })}
              >
                Editar
              </button>
              <button
                type="button"
                className={botonSimple}
                aria-label={`Nuevo QR de ${mesa.nombre}`}
                onClick={() => editar({ tipo: 'regenerar', mesa })}
              >
                Nuevo QR
              </button>
            </div>
          </li>
        ))}
      </ul>
      {edicion && (
        <EditarMesa
          edicion={edicion}
          alCerrar={() => setEdicion(null)}
          alGuardar={(mesa) => {
            setEdicion(null);
            setAviso(`${mesa.nombre} actualizada.`);
            actualizar(version + 1);
            if ('token' in mesa) setQr(mesa);
          }}
        />
      )}
      {qr && <CodigoQr mesa={qr} nombre={nombre} alCerrar={() => setQr(null)} />}
    </section>
  );
}

function EditarMesa({
  edicion,
  alCerrar,
  alGuardar,
}: {
  edicion: Edicion;
  alCerrar: () => void;
  alGuardar: (mesa: MesaDelNegocio | MesaConToken) => void;
}) {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [nombre, setNombre] = useState(edicion.tipo === 'crear' ? '' : edicion.mesa.nombre);
  const [activa, setActiva] = useState(edicion.tipo !== 'crear' && edicion.mesa.activa);
  const [error, setError] = useState('');
  const [esperando, setEsperando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (esperando || (edicion.tipo !== 'regenerar' && !nombre.trim())) return;
    setEsperando(true);
    setError('');
    try {
      const mesa = await ejecutar((token) => {
        if (edicion.tipo === 'crear') return crearMesa(subdominio, token, nombre.trim());
        if (edicion.tipo === 'regenerar')
          return regenerarCodigoMesa(subdominio, token, edicion.mesa.id);
        return cambiarMesa(subdominio, token, edicion.mesa.id, { nombre: nombre.trim(), activa });
      });
      alGuardar(mesa);
    } catch (e) {
      setError(mensajeDelPersonal(e));
    } finally {
      setEsperando(false);
    }
  }

  const titulo =
    edicion.tipo === 'crear'
      ? 'Nueva mesa'
      : edicion.tipo === 'editar'
        ? 'Editar mesa'
        : 'Regenerar código QR';
  return (
    <HojaDelPersonal
      titulo={titulo}
      alCerrar={() => {
        if (!esperando) alCerrar();
      }}
    >
      <form
        onSubmit={(e) => {
          void guardar(e);
        }}
        className="space-y-4"
      >
        {edicion.tipo === 'regenerar' ? (
          <p>
            El código impreso de <strong>{edicion.mesa.nombre}</strong> dejará de servir al generar
            uno nuevo.
          </p>
        ) : (
          <label className="grid gap-2 text-apoyo font-semibold">
            Nombre de la mesa
            <input
              className={campo}
              required
              maxLength={60}
              placeholder="Terraza 1"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </label>
        )}
        {edicion.tipo === 'editar' && (
          <label className="flex min-h-11 items-center gap-2 text-apoyo font-semibold">
            <input
              type="checkbox"
              className="accent-marca"
              checked={activa}
              onChange={(e) => setActiva(e.target.checked)}
            />{' '}
            Mesa activa
          </label>
        )}
        {error && (
          <p role="status" className="text-apoyo font-semibold text-marca-texto">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={botonMarca} disabled={esperando}>
            {esperando
              ? 'Guardando…'
              : edicion.tipo === 'regenerar'
                ? 'Generar nuevo QR'
                : 'Guardar mesa'}
          </button>
          <button type="button" className={botonSimple} disabled={esperando} onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </HojaDelPersonal>
  );
}
