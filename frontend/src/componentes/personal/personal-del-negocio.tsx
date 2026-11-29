'use client';

import { type FormEvent, useEffect, useEffectEvent, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { IconoMas } from '@/componentes/ui/iconos';
import {
  cambiarPersona,
  crearPersona,
  listarPersonal,
  type PersonaDelNegocio,
  type RolDePersonal,
  restablecerPin,
  revocarSesiones,
} from '@/lib/api';
import { botonMarca, botonSimple, campo, panel, roles } from './estilos';
import { HojaDelPersonal } from './hoja-del-personal';
import { mensajeDelPersonal, useSesionDelPersonal } from './sesion-del-personal';

type Edicion =
  | { tipo: 'alta' }
  | { tipo: 'editar' | 'pin' | 'revocar'; persona: PersonaDelNegocio };

export function PersonalDelNegocio() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [personas, setPersonas] = useState<PersonaDelNegocio[] | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [aviso, setAviso] = useState('');
  const [version, refrescar] = useState(0);
  const recuperar = useEffectEvent(() => ejecutar((token) => listarPersonal(subdominio, token)));

  // biome-ignore lint/correctness/useExhaustiveDependencies: La lista se vuelve a leer después de una operación o al reintentar.
  useEffect(() => {
    let activo = true;
    void recuperar()
      .then((datos) => {
        if (activo) setPersonas(datos);
      })
      .catch((e) => {
        if (activo) setAviso(mensajeDelPersonal(e));
      });
    return () => {
      activo = false;
    };
  }, [version]);

  function abrir(accion: Edicion) {
    setAviso('');
    setEdicion(accion);
  }

  return (
    <section aria-labelledby="seccion-personal">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="rotulo text-marca-texto">Equipo</p>
          <h2 id="seccion-personal" className="mt-1 font-display text-4xl">
            Personal
          </h2>
          <p className="mt-2 text-apoyo text-tinta-suave">
            Gestiona accesos, roles y sesiones del negocio.
          </p>
        </div>
        <button type="button" className={botonMarca} onClick={() => abrir({ tipo: 'alta' })}>
          <IconoMas className="size-4" /> Nueva persona
        </button>
      </header>
      {aviso && (
        <p role="status" className="mb-4 text-apoyo font-semibold text-marca-texto">
          {aviso}
        </p>
      )}
      {!personas && !aviso && <p role="status">Cargando el personal…</p>}
      {!personas && aviso && (
        <button type="button" className={botonSimple} onClick={() => refrescar(version + 1)}>
          Reintentar
        </button>
      )}
      {personas?.length === 0 && (
        <p className={`${panel} p-6 text-tinta-suave`}>Todavía no hay personal registrado.</p>
      )}
      <ul className="grid gap-3">
        {personas?.map((persona) => (
          <li
            key={persona.id}
            className={`${panel} flex flex-wrap items-center justify-between gap-4 px-5 py-4`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-fondo font-display text-xl text-marca-texto"
              >
                {inicial(persona.nombre)}
              </span>
              <div className="min-w-0">
                <h3 className="break-words font-display text-2xl">{persona.nombre}</h3>
                <p className="text-apoyo text-tinta-suave">
                  {roles[persona.rol]} · {persona.activo ? 'Activa' : 'Desactivada'}
                  {persona.activo &&
                    persona.bloqueadoHasta &&
                    Date.parse(persona.bloqueadoHasta) > Date.now() && (
                      <>
                        {' '}
                        · Bloqueada hasta{' '}
                        <time dateTime={persona.bloqueadoHasta}>
                          {new Intl.DateTimeFormat('es-PE', {
                            hour: 'numeric',
                            minute: '2-digit',
                          }).format(new Date(persona.bloqueadoHasta))}
                        </time>
                      </>
                    )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={botonSimple}
                aria-label={`Editar a ${persona.nombre}`}
                onClick={() => abrir({ tipo: 'editar', persona })}
              >
                Editar
              </button>
              <button
                type="button"
                className={botonSimple}
                aria-label={`Restablecer PIN de ${persona.nombre}`}
                onClick={() => abrir({ tipo: 'pin', persona })}
              >
                Restablecer PIN
              </button>
              <button
                type="button"
                className={botonSimple}
                aria-label={`Cerrar sesiones de ${persona.nombre}`}
                onClick={() => abrir({ tipo: 'revocar', persona })}
              >
                Cerrar sesiones
              </button>
            </div>
          </li>
        ))}
      </ul>
      {edicion && (
        <EditorPersonal
          edicion={edicion}
          alCerrar={() => setEdicion(null)}
          alGuardar={(aviso) => {
            setEdicion(null);
            setAviso(aviso);
            refrescar(version + 1);
          }}
        />
      )}
    </section>
  );
}

function EditorPersonal({
  edicion,
  alCerrar,
  alGuardar,
}: {
  edicion: Edicion;
  alCerrar: () => void;
  alGuardar: (aviso: string) => void;
}) {
  const { subdominio, ejecutar, restaurar, estado } = useSesionDelPersonal();
  const inicial = edicion.tipo === 'alta' ? null : edicion.persona;
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [rol, setRol] = useState<RolDePersonal>(inicial?.rol ?? 'preparacion');
  const [activo, setActivo] = useState(inicial?.activo ?? true);
  const [pin, setPin] = useState('');
  const [repetido, setRepetido] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const datos = edicion.tipo === 'alta' || edicion.tipo === 'editar';
  const credencial = edicion.tipo === 'alta' || edicion.tipo === 'pin';

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado || (datos && !nombre.trim())) return;
    if (credencial && pin !== repetido) {
      setAviso('Los PIN no coinciden.');
      return;
    }
    setOcupado(true);
    setAviso('');
    try {
      switch (edicion.tipo) {
        case 'alta':
          await ejecutar((token) =>
            crearPersona(subdominio, token, { nombre: nombre.trim(), rol, pin }),
          );
          alGuardar(`${nombre.trim()} se agregó al personal.`);
          return;
        case 'editar':
          await ejecutar((token) =>
            cambiarPersona(subdominio, token, edicion.persona.id, {
              nombre: nombre.trim(),
              rol,
              activo,
            }),
          );
          alGuardar(`${nombre.trim()} actualizada.`);
          break;
        case 'pin':
          await ejecutar((token) => restablecerPin(subdominio, token, edicion.persona.id, pin));
          alGuardar(`PIN restablecido para ${edicion.persona.nombre}.`);
          break;
        case 'revocar':
          await ejecutar((token) => revocarSesiones(subdominio, token, edicion.persona.id));
          alGuardar(`Sesiones cerradas para ${edicion.persona.nombre}.`);
          break;
      }
      if (estado.fase === 'panel' && estado.sesion.persona.id === edicion.persona.id)
        await restaurar();
    } catch (e) {
      setAviso(mensajeDelPersonal(e));
    } finally {
      setOcupado(false);
    }
  }

  const titulos = {
    alta: 'Nueva persona',
    editar: 'Editar persona',
    pin: 'Restablecer PIN',
    revocar: 'Cerrar sesiones',
  };
  return (
    <HojaDelPersonal
      titulo={titulos[edicion.tipo]}
      alCerrar={() => {
        if (!ocupado) alCerrar();
      }}
    >
      <form
        onSubmit={(e) => {
          void guardar(e);
        }}
        className="space-y-4"
      >
        {datos && (
          <>
            <label className="grid gap-2 text-apoyo font-semibold">
              Nombre
              <input
                className={campo}
                required
                maxLength={60}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-apoyo font-semibold">
              Rol
              <select
                className={campo}
                value={rol}
                onChange={(e) => setRol(e.target.value as RolDePersonal)}
              >
                {Object.entries(roles).map(([id, texto]) => (
                  <option key={id} value={id}>
                    {texto}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {edicion.tipo === 'editar' && (
          <label className="flex min-h-11 items-center gap-2 text-apoyo font-semibold">
            <input
              type="checkbox"
              checked={activo}
              className="accent-marca"
              onChange={(e) => setActivo(e.target.checked)}
            />{' '}
            Persona activa
          </label>
        )}
        {credencial && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-2 text-apoyo font-semibold">
              PIN
              <input
                className={campo}
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-apoyo font-semibold">
              Confirmar PIN
              <input
                className={campo}
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={repetido}
                onChange={(e) => setRepetido(e.target.value)}
              />
            </label>
          </div>
        )}
        {edicion.tipo === 'revocar' && (
          <p>
            Las sesiones abiertas de <strong>{edicion.persona.nombre}</strong> tendrán que volver a
            iniciar sesión.
          </p>
        )}
        {aviso && (
          <p role="status" className="text-apoyo font-semibold text-marca-texto">
            {aviso}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={botonMarca} disabled={ocupado}>
            {ocupado
              ? 'Guardando…'
              : edicion.tipo === 'revocar'
                ? 'Cerrar sus sesiones'
                : 'Guardar'}
          </button>
          <button type="button" className={botonSimple} disabled={ocupado} onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
    </HojaDelPersonal>
  );
}
