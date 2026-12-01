'use client';

import { useState } from 'react';
import { botonMarca, botonSimple, campo } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import {
  cambiarSeccion,
  crearSeccion,
  eliminarSeccion,
  type SeccionAdministrada,
} from '@/lib/api-de-catalogo';
import type { EjecutarCatalogo } from './use-catalogo';

export function SeccionDelCatalogo({
  seccion,
  operar,
  cerrar,
  alGuardar,
}: {
  seccion?: SeccionAdministrada;
  operar: EjecutarCatalogo;
  cerrar: () => void;
  alGuardar: () => void;
}) {
  const [nombre, setNombre] = useState(seccion?.nombre ?? '');
  const [visible, setVisible] = useState(seccion?.visible ?? true);
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');

  async function guardar(eliminar = false) {
    if (ocupado || (!eliminar && !nombre.trim())) return;
    setOcupado(true);
    setFallo('');
    try {
      if (seccion && eliminar)
        await operar((sub, token) => eliminarSeccion(sub, token, seccion.id));
      else if (seccion)
        await operar((sub, token) => cambiarSeccion(sub, token, seccion.id, { nombre, visible }));
      else await operar((sub, token) => crearSeccion(sub, token, nombre));
      alGuardar();
    } catch (e) {
      setFallo(mensajeDelPersonal(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <HojaDelPersonal
      titulo={seccion ? 'Editar sección' : 'Nueva sección'}
      alCerrar={() => {
        if (!ocupado) cerrar();
      }}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void guardar();
        }}
      >
        <label className="grid gap-1 font-semibold">
          Nombre de la sección
          <input
            className={campo}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={60}
            required
          />
        </label>
        {seccion && (
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-marca"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />{' '}
            Visible en la carta
          </label>
        )}
        {fallo && (
          <p role="alert" className="text-apoyo font-semibold text-marca-texto">
            {fallo}
          </p>
        )}
        {confirmar && <p className="text-apoyo">¿Eliminar la sección «{seccion?.nombre}»?</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={botonMarca} disabled={ocupado}>
            Guardar sección
          </button>
          {seccion && (
            <button
              type="button"
              className={botonSimple}
              disabled={ocupado}
              onClick={() => {
                if (confirmar) void guardar(true);
                else setConfirmar(true);
              }}
            >
              {confirmar ? 'Confirmar eliminación' : 'Eliminar sección'}
            </button>
          )}
        </div>
      </form>
    </HojaDelPersonal>
  );
}
