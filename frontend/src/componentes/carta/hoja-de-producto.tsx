'use client';

import Image from 'next/image';
import { useEffect, useId, useRef } from 'react';
import type { ProductoDeCarta } from '@/lib/api';
import { FotoDeProducto } from './foto-de-producto';
import { Precio } from './precio';

type Props = { producto: ProductoDeCarta; alCerrar: () => void };

export function HojaDeProducto({ producto, alCerrar }: Props) {
  const hoja = useRef<HTMLDialogElement>(null);
  const titulo = useId();

  useEffect(() => {
    const dialogo = hoja.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-superficie text-tinta backdrop:bg-tinta/65 sm:inset-0 sm:m-auto sm:max-w-xl sm:rounded-3xl sm:backdrop:backdrop-blur-sm"
    >
      <div className="relative isolate flex min-h-64 items-end overflow-hidden bg-marca text-[#fff]">
        {producto.foto ? (
          <Image
            src={producto.foto}
            alt=""
            fill
            sizes="(min-width: 640px) 36rem, 100vw"
            className="-z-20 object-cover"
          />
        ) : (
          <div className="absolute inset-0 -z-20">
            <FotoDeProducto nombre={producto.nombre} />
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-t from-[#000] via-[#000]/90 via-[calc(100%-7rem)] to-transparent"
        />
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar producto"
          className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-superficie text-2xl text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          <span aria-hidden="true">×</span>
        </button>
        <div className="px-6 pt-28 pb-12 sm:px-8">
          <h2 id={titulo} className="font-display text-4xl text-balance">
            {producto.nombre}
          </h2>
          {producto.descripcion && (
            <p className="mt-2 font-display text-lg italic">{producto.descripcion}</p>
          )}
        </div>
      </div>

      <div className="relative -mt-6 space-y-6 rounded-t-3xl bg-superficie px-6 pt-5 pb-8 sm:px-8">
        <p className="text-sm font-semibold text-marca-texto">
          {producto.disponible ? 'Disponible' : 'Agotado'}
        </p>
        {producto.tamanos.length > 0 && (
          <section>
            <h3 className="font-display text-2xl">Tamaños</h3>
            <ul className="mt-2 divide-y divide-linea">
              {producto.tamanos.map(
                ({ id, nombre, precioCentimos, saboresMaximos, disponible }) => (
                  <li key={id} className="flex items-baseline justify-between gap-3 py-2">
                    <div>
                      <p className="font-semibold">{nombre}</p>
                      {saboresMaximos > 0 && (
                        <p className="text-sm text-tinta-suave">
                          Hasta {saboresMaximos} {saboresMaximos === 1 ? 'sabor' : 'sabores'}
                        </p>
                      )}
                      {!disponible && <p className="text-sm text-tinta-suave">Agotado</p>}
                    </div>
                    <Precio centimos={precioCentimos} />
                  </li>
                ),
              )}
            </ul>
          </section>
        )}
        {producto.sabores.length > 0 && (
          <section>
            <h3 className="font-display text-2xl">Sabores</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {producto.sabores.map(({ id, nombre, disponible }) => (
                <li key={id} className="rounded-full border border-linea px-3 py-1 text-sm">
                  {nombre}
                  {!disponible && ' · Agotado'}
                </li>
              ))}
            </ul>
          </section>
        )}
        {producto.toppings.length > 0 && (
          <section>
            <h3 className="font-display text-2xl">Toppings</h3>
            <ul className="mt-2 divide-y divide-linea">
              {producto.toppings.map(({ id, nombre, incluido, precioCentimos, disponible }) => (
                <li key={id} className="flex items-baseline justify-between gap-3 py-2">
                  <span>
                    {nombre}
                    {!disponible && ' · Agotado'}
                  </span>
                  {incluido ? (
                    <span className="text-sm text-tinta-suave">Incluido</span>
                  ) : (
                    <Precio centimos={precioCentimos} />
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </dialog>
  );
}
