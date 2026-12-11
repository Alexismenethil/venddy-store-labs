'use client';

import { useState } from 'react';
import { botonSimple, campo, panel } from '@/componentes/personal/estilos';
import { Miniatura } from '@/componentes/personal/miniatura';
import { IconoMas } from '@/componentes/ui/iconos';
import type { ProductoAdministrado, SeccionAdministrada } from '@/lib/api-de-catalogo';
import { soles } from '@/lib/montos';

export interface AccionesDeLista {
  crearProducto: (seccionId?: string) => void;
  editarProducto: (producto: ProductoAdministrado) => void;
  cambiarProducto: (id: string, cambio: { visible?: boolean; disponible?: boolean }) => void;
  moverProducto: (seccionId: string, id: string, pasos: number) => void;
  eliminarProducto: (producto: ProductoAdministrado) => void;
  editarSeccion: (seccion?: SeccionAdministrada) => void;
  moverSeccion: (id: string, pasos: number) => void;
}

const CLAVE_PLEGADAS = 'venddy:secciones-plegadas';

function leerPlegadas(): string[] {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE_PLEGADAS) ?? '[]');
    return Array.isArray(guardadas) ? guardadas : [];
  } catch {
    return [];
  }
}

export function ListaDeProductos({
  secciones,
  acciones,
  ocupada,
  seleccion,
}: {
  secciones: SeccionAdministrada[];
  acciones: AccionesDeLista;
  ocupada: boolean;
  seleccion?: string;
}) {
  const [filtro, setFiltro] = useState('');
  const [plegadas, setPlegadas] = useState(leerPlegadas);
  const busqueda = filtro.trim().toLocaleLowerCase('es');
  const todasPlegadas = secciones.length > 0 && secciones.every(({ id }) => plegadas.includes(id));

  function plegar(ids: string[]) {
    setPlegadas(ids);
    localStorage.setItem(CLAVE_PLEGADAS, JSON.stringify(ids));
  }

  return (
    <div className="@container min-w-0">
      <div className="flex gap-2">
        <label className="block min-w-0 flex-1">
          <span className="sr-only">Buscar producto</span>
          <input
            type="search"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Buscar producto"
            className={campo}
          />
        </label>
        <button
          type="button"
          className={`${botonSimple} shrink-0`}
          onClick={() => plegar(todasPlegadas ? [] : secciones.map(({ id }) => id))}
        >
          {todasPlegadas ? 'Desplegar todo' : 'Plegar todo'}
        </button>
      </div>
      <div className="mt-5 grid gap-6">
        {secciones.map((seccion, i) => {
          const productos = seccion.productos.filter(({ nombre }) =>
            nombre.toLocaleLowerCase('es').includes(busqueda),
          );
          if (busqueda && !productos.length) return null;
          const abierta = Boolean(busqueda) || !plegadas.includes(seccion.id);
          const total = seccion.productos.length;
          return (
            <section key={seccion.id} className="min-w-0">
              <header className="mb-2 flex flex-wrap items-center justify-between gap-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl">
                    <button
                      type="button"
                      aria-expanded={abierta}
                      onClick={() =>
                        plegar(
                          abierta
                            ? [...plegadas, seccion.id]
                            : plegadas.filter((id) => id !== seccion.id),
                        )
                      }
                      className="flex items-center gap-2 text-left"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`size-5 shrink-0 text-tinta-suave transition-transform ${abierta ? 'rotate-90' : ''}`}
                      >
                        <path d="m9 6 6 6-6 6" />
                      </svg>
                      {seccion.nombre}
                      <span className="font-sans text-nota font-medium text-tinta-suave">
                        {total} {total === 1 ? 'producto' : 'productos'}
                      </span>
                    </button>
                  </h3>
                  {!seccion.visible && (
                    <span className="rounded-full bg-superficie px-2 py-1 text-nota text-tinta-suave">
                      Oculta
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    className={`${botonSimple} !px-2.5`}
                    disabled={ocupada || i === 0}
                    aria-label={`Subir ${seccion.nombre}`}
                    onClick={() => acciones.moverSeccion(seccion.id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={`${botonSimple} !px-2.5`}
                    disabled={ocupada || i === secciones.length - 1}
                    aria-label={`Bajar ${seccion.nombre}`}
                    onClick={() => acciones.moverSeccion(seccion.id, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`${botonSimple} !px-2.5`}
                    aria-label={`Editar sección ${seccion.nombre}`}
                    onClick={() => acciones.editarSeccion(seccion)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={`${botonSimple} !px-2.5`}
                    aria-label={`Agregar producto a ${seccion.nombre}`}
                    onClick={() => acciones.crearProducto(seccion.id)}
                  >
                    <IconoMas className="size-4" />
                  </button>
                </div>
              </header>
              {!abierta ? null : productos.length ? (
                <ul className="grid gap-2 @4xl:grid-cols-2">
                  {productos.map((producto) => (
                    <FilaDeProducto
                      key={producto.id}
                      producto={producto}
                      seleccionado={producto.id === seleccion}
                      ocupado={ocupada}
                      seccion={seccion}
                      acciones={acciones}
                    />
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl border border-dashed border-linea p-4 text-apoyo text-tinta-suave">
                  Todavía no hay productos en esta sección.
                </p>
              )}
            </section>
          );
        })}
        {busqueda &&
          !secciones.some(({ productos }) =>
            productos.some(({ nombre }) => nombre.toLocaleLowerCase('es').includes(busqueda)),
          ) && (
            <p className="rounded-2xl border border-linea p-5 text-tinta-suave">
              No hay productos que coincidan.
            </p>
          )}
        <button
          type="button"
          className={`${botonSimple} justify-self-start`}
          onClick={() => acciones.editarSeccion()}
        >
          <IconoMas className="size-4" /> Nueva sección
        </button>
      </div>
    </div>
  );
}

function FilaDeProducto({
  producto,
  seleccionado,
  ocupado,
  seccion,
  acciones,
}: {
  producto: ProductoAdministrado;
  seleccionado: boolean;
  ocupado: boolean;
  seccion: SeccionAdministrada;
  acciones: AccionesDeLista;
}) {
  const [menu, setMenu] = useState(false);
  const { id, nombre, foto, visible, disponible, stock } = producto;
  const precio = Math.min(
    ...producto.tamanos.filter((t) => t.disponible).map(({ precioCentimos }) => precioCentimos),
  );
  const indice = seccion.productos.findIndex((p) => p.id === id);
  return (
    <li
      className={`${panel} relative grid gap-1.5 p-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${seleccionado ? 'ring-2 ring-marca' : ''}`}
    >
      <button
        type="button"
        aria-label={`Editar ${nombre}`}
        onClick={() => acciones.editarProducto(producto)}
        className="flex min-w-0 items-center gap-3 rounded-2xl text-left"
      >
        <Miniatura foto={foto} nombre={nombre} clase="size-[72px]" />
        <span className="min-w-0 pr-1">
          <span className="block wrap-anywhere font-display text-xl leading-tight">{nombre}</span>
          <span className="mt-0.5 block text-nota text-tinta-suave">
            {Number.isFinite(precio) ? `desde ${soles(precio)}` : 'Sin tamaños disponibles'}
          </span>
          <span className="mt-1 flex flex-wrap gap-1 text-nota font-medium text-marca-texto">
            {!visible && <span className="rounded-full bg-fondo px-2">Oculto</span>}
            {(!disponible || stock?.cantidad === 0) && (
              <span className="rounded-full bg-fondo px-2">No disponible</span>
            )}
            {stock && <span className="rounded-full bg-fondo px-2">Stock {stock.cantidad}</span>}
          </span>
        </span>
      </button>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={disponible}
          aria-label={`Disponible: ${nombre}`}
          disabled={ocupado}
          onClick={() => acciones.cambiarProducto(id, { disponible: !disponible })}
          className="flex min-h-11 items-center gap-2 rounded-full px-1 text-nota font-semibold"
        >
          <span
            className={`relative h-6 w-10 rounded-full border border-linea ${disponible ? 'bg-marca' : 'bg-fondo'}`}
            aria-hidden="true"
          >
            <span
              className={`absolute top-[3px] size-4 rounded-full ${disponible ? 'right-[3px] bg-sobre-marca' : 'left-[3px] bg-tinta-suave'}`}
            />
          </span>
        </button>
        <button
          type="button"
          className={`${botonSimple} !size-11 !px-0`}
          aria-expanded={menu}
          aria-label={`Acciones para ${nombre}`}
          onClick={() => setMenu(!menu)}
        >
          ···
        </button>
        {menu && (
          <div className="absolute right-2 top-full z-20 mt-1 grid min-w-36 rounded-2xl border border-linea bg-superficie p-1.5 shadow-media">
            <button
              type="button"
              disabled={ocupado}
              className="rounded-xl px-3 py-2 text-left hover:bg-fondo"
              onClick={() => {
                setMenu(false);
                acciones.cambiarProducto(id, { visible: !visible });
              }}
            >
              {visible ? 'Ocultar' : 'Mostrar'}
            </button>
            <button
              type="button"
              disabled={ocupado || indice === 0}
              className="rounded-xl px-3 py-2 text-left hover:bg-fondo disabled:opacity-40"
              onClick={() => {
                setMenu(false);
                acciones.moverProducto(seccion.id, id, -1);
              }}
            >
              Subir
            </button>
            <button
              type="button"
              disabled={ocupado || indice === seccion.productos.length - 1}
              className="rounded-xl px-3 py-2 text-left hover:bg-fondo disabled:opacity-40"
              onClick={() => {
                setMenu(false);
                acciones.moverProducto(seccion.id, id, 1);
              }}
            >
              Bajar
            </button>
            <button
              type="button"
              disabled={ocupado}
              className="rounded-xl px-3 py-2 text-left font-semibold text-marca-texto hover:bg-fondo"
              onClick={() => {
                setMenu(false);
                acciones.eliminarProducto(producto);
              }}
            >
              Eliminar
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
