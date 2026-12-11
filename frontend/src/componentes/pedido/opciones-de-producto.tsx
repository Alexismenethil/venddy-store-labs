'use client';

import Image from 'next/image';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { Precio } from '@/componentes/carta/precio';
import { IconoCheck, IconoMas } from '@/componentes/ui/iconos';
import type { ProductoDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { SelectorDeCantidad } from './selector-de-cantidad';
import type { LineaDeLaPestana } from './tipos-de-pedido';

const NOTA_MAXIMA = 140;
const EXTRAS_MAXIMOS = 10;
const foco =
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento';

export function OpcionesDeProducto({
  producto,
  alAgregar,
}: {
  producto: ProductoDeCarta;
  alAgregar?: (linea: LineaDeLaPestana) => void;
}) {
  const [tamanoId, setTamanoId] = useState(
    () => producto.tamanos.find(({ disponible }) => disponible)?.id,
  );
  const [sabores, setSabores] = useState<string[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const [cantidad, setCantidad] = useState(1);
  const [nota, setNota] = useState('');
  const grupo = useId();
  const tamano = producto.tamanos.find(({ id }) => id === tamanoId);
  const maximo = Math.min(tamano?.saboresMaximos ?? 0, 10);
  const habilitado = Boolean(producto.disponible && tamano && alAgregar);
  const toppings = producto.toppings.filter(
    ({ id, incluido, disponible }) => disponible && (incluido || extras.includes(id)),
  );
  const precioUnitarioCentimos = toppings.reduce(
    (total, extra) => total + (extra.incluido ? 0 : extra.precioCentimos),
    tamano?.precioCentimos ?? 0,
  );
  const total = precioUnitarioCentimos * cantidad;
  const faltaSabor = maximo > 0 && sabores.length === 0;

  function agregar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!alAgregar || !tamano || !habilitado || faltaSabor) return;
    alAgregar({
      id: crypto.randomUUID(),
      producto: producto.nombre,
      tamano: tamano.nombre,
      foto: producto.foto,
      precioUnitarioCentimos,
      opciones: [
        ...producto.sabores.filter(({ id }) => sabores.includes(id)).map(({ nombre }) => nombre),
        ...toppings.map(({ nombre }) => nombre),
      ],
      solicitud: {
        productoId: producto.id,
        tamanoId: tamano.id,
        cantidad,
        saborIds: sabores,
        toppingIds: extras,
        nota,
      },
    });
  }

  return (
    <form onSubmit={agregar}>
      <div data-hoja-cuerpo="" className="space-y-8 px-6 pt-3 pb-8 sm:px-8">
        {producto.tamanos.length > 0 && (
          <fieldset>
            <Leyenda titulo="Tamaños">
              {producto.tamanos.length} {producto.tamanos.length === 1 ? 'opción' : 'opciones'}
            </Leyenda>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {producto.tamanos.map((otro) => {
                const elegido = tamanoId === otro.id;
                return (
                  <label
                    key={otro.id}
                    className={unirClases(
                      'relative flex min-h-11 cursor-pointer flex-col gap-1 rounded-[1.1rem] p-3.5 pr-9 shadow-suave transition-[box-shadow,background-color] duration-200',
                      elegido ? 'bg-superficie ring-2 ring-marca' : 'bg-fondo ring-1 ring-linea',
                      'has-disabled:cursor-default has-disabled:shadow-none',
                      foco,
                    )}
                  >
                    <input
                      type="radio"
                      name={grupo}
                      className="sr-only"
                      checked={elegido}
                      disabled={!producto.disponible || !otro.disponible}
                      onChange={() => {
                        setTamanoId(otro.id);
                        setSabores((previos) =>
                          previos.slice(0, Math.min(otro.saboresMaximos, 10)),
                        );
                      }}
                    />
                    <span className="font-display text-realce leading-tight text-tinta">
                      {otro.nombre}
                    </span>
                    {otro.saboresMaximos > 0 && (
                      <span className="text-nota text-tinta-suave">
                        Hasta {otro.saboresMaximos}{' '}
                        {otro.saboresMaximos === 1 ? 'sabor' : 'sabores'}
                      </span>
                    )}
                    {!otro.disponible && (
                      <span className="text-nota text-tinta-suave">Agotado</span>
                    )}
                    <Precio
                      centimos={otro.precioCentimos}
                      className="mt-auto pt-1 text-realce font-semibold text-tinta"
                    />
                    <Marca elegida={elegido} />
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {producto.sabores.length > 0 && (
          <fieldset>
            <Leyenda titulo="Sabores">
              {maximo > 0 && (
                <span className={unirClases('tabular-nums', !faltaSabor && 'text-marca-texto')}>
                  {sabores.length}/{maximo}
                </span>
              )}
            </Leyenda>
            {maximo > 0 && (
              <p className="-mt-1 mb-3 text-nota text-tinta-suave">
                Elige al menos 1 y hasta {maximo}.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {producto.sabores.map(({ id, nombre, foto, disponible }) => {
                const elegido = sabores.includes(id);
                return (
                  <label
                    key={id}
                    className={unirClases(
                      'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full py-1 pr-4 pl-1 text-apoyo font-semibold transition-[background-color,color,box-shadow] duration-200',
                      elegido
                        ? 'bg-marca text-sobre-marca shadow-suave'
                        : 'bg-fondo text-tinta ring-1 ring-linea',
                      'has-disabled:cursor-default has-disabled:text-tinta-suave',
                      foco,
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={elegido}
                      className="sr-only"
                      disabled={
                        !producto.disponible ||
                        !disponible ||
                        (!elegido && sabores.length >= maximo)
                      }
                      onChange={(e) =>
                        setSabores(
                          e.target.checked
                            ? [...sabores, id]
                            : sabores.filter((otro) => otro !== id),
                        )
                      }
                    />
                    {foto ? (
                      <Image
                        src={foto}
                        alt=""
                        width={36}
                        height={36}
                        className="size-9 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={unirClases(
                          'grid size-9 place-items-center rounded-full font-display text-base',
                          elegido ? 'bg-sobre-marca text-marca' : 'bg-superficie text-marca-texto',
                        )}
                      >
                        {inicial(nombre)}
                      </span>
                    )}
                    <span>{nombre}</span>
                    {!disponible && <span className="text-nota font-normal">Agotado</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {producto.toppings.length > 0 && (
          <fieldset>
            <Leyenda titulo="Extras">
              {producto.toppings.some(({ incluido }) => incluido) ? 'Lo que lleva y más' : null}
            </Leyenda>
            <div className="divide-y divide-linea overflow-hidden rounded-[1.1rem] bg-fondo shadow-suave ring-1 ring-linea">
              {producto.toppings.map(({ id, nombre, precioCentimos, incluido, disponible }) => {
                const elegido = extras.includes(id);
                const marcado = incluido ? disponible : elegido;
                return (
                  <label
                    key={id}
                    className={unirClases(
                      'flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 has-disabled:cursor-default',
                      foco,
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={marcado}
                      disabled={
                        incluido ||
                        !producto.disponible ||
                        !disponible ||
                        (!elegido && extras.length >= EXTRAS_MAXIMOS)
                      }
                      onChange={(e) =>
                        setExtras(
                          e.target.checked ? [...extras, id] : extras.filter((otro) => otro !== id),
                        )
                      }
                    />
                    <span
                      aria-hidden="true"
                      className={unirClases(
                        'grid size-5.5 shrink-0 place-items-center rounded-md transition-colors duration-200',
                        marcado
                          ? 'bg-marca text-sobre-marca'
                          : 'bg-superficie ring-1 ring-tinta-suave',
                      )}
                    >
                      {marcado && <IconoCheck className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 text-lectura text-tinta">
                      {nombre}
                      {!disponible && ' · Agotado'}
                    </span>
                    {incluido ? (
                      <span className="rotulo text-tinta-suave">Incluido</span>
                    ) : (
                      <span className="text-apoyo font-semibold text-tinta">
                        + <Precio centimos={precioCentimos} />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <section className="flex items-center justify-between gap-4">
          <div>
            <h3 className="rotulo text-marca-texto">Cantidad</h3>
            <p className="mt-1 text-nota text-tinta-suave">Máximo 20 por pedido</p>
          </div>
          <SelectorDeCantidad
            cantidad={cantidad}
            alCambiar={setCantidad}
            deshabilitado={!habilitado}
          />
        </section>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor={`${grupo}-nota`} className="rotulo text-marca-texto">
              Mensaje <span className="tracking-normal text-tinta-suave">(opcional)</span>
            </label>
            <span className="text-menudo tabular-nums text-tinta-suave">
              {nota.length}/{NOTA_MAXIMA}
            </span>
          </div>
          <textarea
            id={`${grupo}-nota`}
            value={nota}
            maxLength={NOTA_MAXIMA}
            rows={2}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Sin maní, por favor…"
            className="w-full resize-none rounded-[1.15rem] bg-fondo px-4 py-3 text-lectura text-tinta shadow-suave ring-1 ring-linea transition-shadow duration-200 placeholder:text-tinta-suave focus:outline-none focus-visible:ring-2 focus-visible:ring-acento"
          />
        </div>
      </div>

      <footer
        data-hoja-pie=""
        className="sticky bottom-0 z-10 bg-superficie flex items-center gap-4 border-t border-linea/70 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8"
      >
        <div className="min-w-24">
          <p className="rotulo text-tinta-suave">
            {cantidad > 1 ? `${cantidad} unidades` : 'Total'}
          </p>
          <Precio
            key={total}
            centimos={total}
            className="cambia mt-1 block text-total font-medium leading-none text-tinta"
          />
        </div>
        <button
          type="submit"
          disabled={!habilitado || faltaSabor}
          className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-[1.2rem] bg-marca px-4 text-nota font-bold uppercase tracking-[0.08em] text-sobre-marca shadow-media transition-[scale,background-color] duration-300 ease-liquido hover:bg-marca/90 active:scale-[0.97] disabled:bg-tinta/12 disabled:text-tinta-suave disabled:shadow-none"
        >
          <IconoMas className="size-4.5" strokeWidth={2.4} />
          Agregar al pedido
        </button>
      </footer>
    </form>
  );
}

function Leyenda({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <legend className="mb-3 flex w-full items-baseline justify-between gap-4">
      <h3 className="rotulo text-marca-texto">{titulo}</h3>
      {children && (
        <span className="shrink-0 text-menudo font-semibold text-tinta-suave">{children}</span>
      )}
    </legend>
  );
}

function Marca({ elegida }: { elegida: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={unirClases(
        'absolute top-3 right-3 grid size-5 place-items-center rounded-full transition-[scale,background-color] duration-300 ease-liquido',
        elegida ? 'scale-100 bg-marca text-sobre-marca' : 'scale-90 ring-1 ring-linea',
      )}
    >
      {elegida && <IconoCheck className="size-3" strokeWidth={3.2} />}
    </span>
  );
}
