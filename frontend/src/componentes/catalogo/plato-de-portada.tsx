'use client';

import Image from 'next/image';
import { useState } from 'react';
import { panel } from '@/componentes/personal/estilos';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { IconoCheck } from '@/componentes/ui/iconos';
import { type CatalogoAdministrado, guardarPlatoDePortada } from '@/lib/api-de-catalogo';
import type { EjecutarCatalogo } from './use-catalogo';

export function PlatoDePortada({
  catalogo,
  operar,
}: {
  catalogo: CatalogoAdministrado;
  operar: EjecutarCatalogo;
}) {
  const platos = catalogo.secciones.flatMap(({ productos }) =>
    productos.flatMap(({ id, nombre, foto, visible }) =>
      foto && visible ? [{ id, nombre, foto }] : [],
    ),
  );
  const [elegido, setElegido] = useState(catalogo.apariencia.platoDePortada);
  const [aviso, setAviso] = useState('');
  const actual = platos.some(({ id }) => id === elegido) ? elegido : null;

  async function elegir(productoId: string | null) {
    const anterior = elegido;
    setElegido(productoId);
    setAviso('');
    try {
      await operar((sub, token) => guardarPlatoDePortada(sub, token, productoId));
      setAviso('Portada guardada.');
    } catch (error) {
      setElegido(anterior);
      setAviso(mensajeDelPersonal(error));
    }
  }

  return (
    <section aria-labelledby="titulo-portada" className={`${panel} grid gap-4 p-5 sm:p-7`}>
      <div>
        <h3 id="titulo-portada" className="font-display text-2xl">
          Foto de portada
        </h3>
        <p className="mt-1 text-apoyo text-tinta-suave">
          El plato que recibe a tus clientes al abrir la carta.
        </p>
      </div>
      {platos.length === 0 ? (
        <p className="text-apoyo text-tinta-suave">
          Sube la foto de un plato en Carta para elegirlo aquí.
        </p>
      ) : (
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
          {[{ id: null, nombre: 'Automática', foto: platos[0]?.foto }, ...platos].map((plato) => {
            const marcado = plato.id === actual;
            return (
              <button
                key={plato.id ?? 'automatica'}
                type="button"
                aria-pressed={marcado}
                onClick={() => {
                  if (!marcado) void elegir(plato.id);
                }}
                className="group grid w-28 shrink-0 snap-start gap-2 text-left"
              >
                <span
                  className={`relative block aspect-4/5 overflow-hidden rounded-2xl bg-fondo ring-offset-2 ring-offset-superficie transition ${marcado ? 'ring-2 ring-marca' : 'ring-1 ring-linea group-hover:ring-tinta/30'}`}
                >
                  {plato.foto && (
                    <Image
                      src={plato.foto}
                      alt=""
                      fill
                      sizes="112px"
                      className={`object-cover ${plato.id === null ? 'opacity-60 grayscale' : ''}`}
                    />
                  )}
                  {marcado && (
                    <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-marca text-sobre-marca">
                      <IconoCheck className="size-3.5" />
                    </span>
                  )}
                </span>
                <span className="line-clamp-2 text-[0.82rem] leading-snug font-medium">
                  {plato.nombre}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {aviso && (
        <p role="status" className="text-apoyo text-tinta-suave">
          {aviso}
        </p>
      )}
    </section>
  );
}
