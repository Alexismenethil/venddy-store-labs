'use client';

import { type FormEvent, useState } from 'react';
import { botonMarca, botonSimple, campo } from '@/componentes/personal/estilos';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { eliminarOpcion, guardarOpcion, retirarFoto, subirFoto } from '@/lib/api-de-catalogo';
import { activarExistencia, desactivarExistencia } from '@/lib/api-de-inventario';
import { ErrorDeLaApi } from '@/lib/cliente-http';
import { centimosDesdeSoles, textoDeSoles } from '@/lib/montos';
import type { Opcion, Tipo } from './opciones-del-negocio';
import { RecortadorDeFoto } from './recortador-de-foto';
import type { EjecutarCatalogo } from './use-catalogo';

export function FormularioDeOpcion({
  tipo,
  opcion,
  operar,
  cargar,
  cerrar,
}: {
  tipo: Tipo;
  opcion?: Opcion;
  operar: EjecutarCatalogo;
  cargar: () => Promise<unknown>;
  cerrar: () => void;
}) {
  const [actual, setActual] = useState(opcion);
  const [nombre, setNombre] = useState(opcion?.nombre ?? '');
  const [precio, setPrecio] = useState(
    opcion && 'precioCentimos' in opcion ? textoDeSoles(opcion.precioCentimos) : '0.00',
  );
  const [control, setControl] = useState(Boolean(opcion && 'stock' in opcion && opcion.stock));
  const [cantidad, setCantidad] = useState('');
  const [archivo, setArchivo] = useState<Blob | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [fallo, setFallo] = useState('');

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const centimos = centimosDesdeSoles(precio);
    if (!nombre.trim() || (tipo === 'toppings' && (centimos === null || centimos > 999_999))) {
      setFallo('Revisa el nombre y el precio de la opción.');
      return;
    }
    setOcupado(true);
    setFallo('');
    try {
      const respuesta = await operar((sub, token) =>
        guardarOpcion(
          sub,
          token,
          tipo,
          {
            nombre: nombre.trim(),
            ...(tipo === 'toppings' && { precioCentimos: centimos ?? 0 }),
          },
          actual?.id,
        ),
      );
      setActual(respuesta);
      if (archivo)
        await operar((sub, token) =>
          subirFoto(sub, token, `sabores/${respuesta.id}/foto`, archivo),
        );
      if ('stock' in respuesta) {
        const existencia = respuesta.stock;
        if (control && !existencia)
          await operar((sub, token) =>
            activarExistencia(sub, token, { toppingId: respuesta.id, cantidad: Number(cantidad) }),
          );
        if (!control && existencia)
          await operar((sub, token) => desactivarExistencia(sub, token, existencia.id));
      }
      await cargar();
      cerrar();
    } catch (error) {
      setFallo(mensajeDelPersonal(error));
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar() {
    if (!actual) return;
    setOcupado(true);
    setFallo('');
    try {
      await operar((sub, token) => eliminarOpcion(sub, token, tipo, actual.id));
      await cargar();
      cerrar();
    } catch (error) {
      setFallo(
        error instanceof ErrorDeLaApi && error.problema?.codigo === 'opcion-en-uso'
          ? `Quita ${actual.nombre} de sus productos antes de eliminarlo. Las opciones con historial de stock se conservan.`
          : mensajeDelPersonal(error),
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        void guardar(e);
      }}
      className="grid gap-3 rounded-2xl border border-linea bg-fondo p-3"
    >
      <label className="grid gap-1 text-apoyo font-semibold">
        Nombre
        <input
          className={campo}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={40}
          required
        />
      </label>
      {tipo === 'toppings' ? (
        <>
          <label className="grid gap-1 text-apoyo font-semibold">
            Precio en soles
            <input
              className={campo}
              inputMode="decimal"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              required
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input
              className="size-4 accent-marca"
              type="checkbox"
              checked={control}
              onChange={(e) => setControl(e.target.checked)}
            />{' '}
            Controlar stock
          </label>
          {control && !(actual && 'stock' in actual && actual.stock) && (
            <label className="grid gap-1 text-apoyo font-semibold">
              Cantidad inicial
              <input
                className={campo}
                type="number"
                min={0}
                max={2147483647}
                step={1}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                required
              />
            </label>
          )}
        </>
      ) : (
        <RecortadorDeFoto
          tipo="sabor"
          foto={actual && 'foto' in actual ? actual.foto : null}
          reservado={ocupado}
          guardar={async (bytes) => {
            if (!actual || !('foto' in actual)) {
              setArchivo(bytes);
              return;
            }
            const { foto } = await operar((sub, token) =>
              subirFoto(sub, token, `sabores/${actual.id}/foto`, bytes),
            );
            setActual({ ...actual, foto });
            await cargar();
          }}
          retirar={async () => {
            if (!actual || !('foto' in actual)) return;
            await operar((sub, token) => retirarFoto(sub, token, `sabores/${actual.id}/foto`));
            setActual({ ...actual, foto: null });
            await cargar();
          }}
        />
      )}
      {archivo && <p className="text-nota text-marca-texto">Foto lista para guardar.</p>}
      {fallo && (
        <p role="alert" className="text-apoyo font-semibold text-marca-texto">
          {fallo}
        </p>
      )}
      {confirmar && <p className="text-apoyo">¿Eliminar «{actual?.nombre}»?</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={botonMarca} disabled={ocupado}>
          {ocupado ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className={botonSimple} disabled={ocupado} onClick={cerrar}>
          Cancelar
        </button>
        {actual && (
          <button
            type="button"
            className={botonSimple}
            disabled={ocupado}
            onClick={() => {
              if (confirmar) void eliminar();
              else setConfirmar(true);
            }}
          >
            {confirmar ? 'Confirmar eliminación' : 'Eliminar'}
          </button>
        )}
      </div>
    </form>
  );
}
