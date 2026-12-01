'use client';

import { useState } from 'react';
import { botonMarca, botonSimple, panel } from '@/componentes/personal/estilos';
import { Miniatura } from '@/componentes/personal/miniatura';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { IconoMas } from '@/componentes/ui/iconos';
import {
  guardarOpcion,
  type SaborDelCatalogo,
  type ToppingDelCatalogo,
} from '@/lib/api-de-catalogo';
import { soles } from '@/lib/montos';
import { FormularioDeOpcion } from './formulario-de-opcion';
import type { EjecutarCatalogo } from './use-catalogo';

export type Opcion = SaborDelCatalogo | ToppingDelCatalogo;
export type Tipo = 'sabores' | 'toppings';

export function OpcionesDelNegocio({
  tipo,
  opciones,
  operar,
  cargar,
}: {
  tipo: Tipo;
  opciones: Opcion[];
  operar: EjecutarCatalogo;
  cargar: () => Promise<unknown>;
}) {
  const [editar, setEditar] = useState<string | null>(null);
  const [fallo, setFallo] = useState('');
  const [cambiando, setCambiando] = useState('');
  async function alternar(opcion: Opcion) {
    setCambiando(opcion.id);
    setFallo('');
    try {
      await operar((sub, token) =>
        guardarOpcion(sub, token, tipo, { disponible: !opcion.disponible }, opcion.id),
      );
      await cargar();
    } catch (error) {
      setFallo(mensajeDelPersonal(error));
    } finally {
      setCambiando('');
    }
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-3xl">{tipo === 'sabores' ? 'Sabores' : 'Toppings'}</h3>
        <button type="button" className={botonMarca} onClick={() => setEditar('nuevo')}>
          <IconoMas className="size-4" />
          {tipo === 'sabores' ? 'Nuevo sabor' : 'Nuevo topping'}
        </button>
      </div>
      {fallo && (
        <p role="alert" className="text-apoyo font-semibold text-marca-texto">
          {fallo}
        </p>
      )}
      {editar === 'nuevo' && (
        <FormularioDeOpcion
          key={tipo}
          tipo={tipo}
          operar={operar}
          cargar={cargar}
          cerrar={() => setEditar(null)}
        />
      )}
      {!opciones.length && editar !== 'nuevo' && (
        <p className={`${panel} p-5 text-tinta-suave`}>Todavía no hay {tipo}.</p>
      )}
      <ul className="grid items-start gap-3 sm:grid-cols-2">
        {opciones.map((opcion) => (
          <li key={opcion.id} className={`${panel} grid min-w-0 gap-3 p-3`}>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={editar === opcion.id}
                onClick={() => setEditar(editar === opcion.id ? null : opcion.id)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left"
              >
                <Miniatura foto={'foto' in opcion ? opcion.foto : null} nombre={opcion.nombre} />
                <span className="grid min-w-0 gap-1">
                  <span className="wrap-anywhere font-display text-xl">{opcion.nombre}</span>
                  {'precioCentimos' in opcion && (
                    <span className="text-nota text-tinta-suave">
                      {soles(opcion.precioCentimos)}
                    </span>
                  )}
                </span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={opcion.disponible}
                aria-label={`Disponible: ${opcion.nombre}`}
                disabled={Boolean(cambiando)}
                onClick={() => {
                  void alternar(opcion);
                }}
                className={opcion.disponible ? botonMarca : botonSimple}
              >
                {opcion.disponible ? 'Disponible' : 'No disponible'}
              </button>
            </div>
            {editar === opcion.id && (
              <FormularioDeOpcion
                tipo={tipo}
                opcion={opcion}
                operar={operar}
                cargar={cargar}
                cerrar={() => setEditar(null)}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
