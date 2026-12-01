'use client';

import { useState } from 'react';
import { botonSimple, panel } from '@/componentes/personal/estilos';
import { Miniatura } from '@/componentes/personal/miniatura';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { IconoMas, IconoMenos } from '@/componentes/ui/iconos';
import type { AjusteDeExistencia, ExistenciaControlada } from '@/lib/api-de-inventario';
import { HistorialDeMovimientos } from './historial-de-movimientos';
import { HojaDeAjuste } from './hoja-de-ajuste';
import { useInventario } from './use-inventario';

export function InventarioDelNegocio() {
  const inventario = useInventario();
  const [filtro, setFiltro] = useState(false);
  const [seleccion, setSeleccion] = useState<{ id: string; hoja: 'ajuste' | 'historial' } | null>(
    null,
  );
  const [fallo, setFallo] = useState<{
    id: string;
    datos: AjusteDeExistencia;
    mensaje: string;
  } | null>(null);
  const agotados = inventario.existencias.filter(({ cantidad }) => cantidad === 0);
  const articulos = filtro ? agotados : inventario.existencias;
  const existencia = inventario.existencias.find(({ id }) => seleccion?.id === id);

  async function ajusteRapido(id: string, datos: AjusteDeExistencia) {
    setFallo(null);
    try {
      await inventario.ajustar(id, datos);
    } catch (error) {
      setFallo({ id, datos, mensaje: mensajeDelPersonal(error) });
    }
  }

  return (
    <section aria-labelledby="titulo-stock" className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="titulo-stock" className="font-display text-4xl tracking-tight sm:text-5xl">
            Stock
          </h2>
          <p className="mt-2 text-apoyo text-tinta-suave">
            {inventario.existencias.length} controlados · {agotados.length}{' '}
            {agotados.length === 1 ? 'agotado' : 'agotados'}
          </p>
        </div>
        <fieldset className="flex gap-1 rounded-full border border-linea bg-superficie p-1">
          <legend className="sr-only">Mostrar stock</legend>
          {(['Todos', 'Agotados'] as const).map((rotulo) => (
            <button
              key={rotulo}
              type="button"
              aria-pressed={filtro === (rotulo === 'Agotados')}
              onClick={() => setFiltro(rotulo === 'Agotados')}
              className="min-h-11 rounded-full px-4 text-apoyo font-semibold aria-pressed:bg-marca aria-pressed:text-sobre-marca"
            >
              {rotulo}
            </button>
          ))}
        </fieldset>
      </header>
      {(inventario.aviso || fallo) && (
        <div role="alert" className="rounded-2xl border border-linea bg-superficie p-4">
          {fallo?.mensaje ?? inventario.aviso}{' '}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              if (fallo) void ajusteRapido(fallo.id, fallo.datos);
              else void inventario.cargar();
            }}
          >
            Reintentar
          </button>
        </div>
      )}
      {inventario.cargando ? (
        <div role="status" className="grid gap-3 sm:grid-cols-2">
          <span className="sr-only">Cargando stock…</span>
          <div aria-hidden="true" className={`${panel} h-24 animate-pulse`} />
          <div aria-hidden="true" className={`${panel} h-24 animate-pulse`} />
        </div>
      ) : articulos.length > 0 ? (
        <ul className="grid gap-3 lg:grid-cols-2">
          {articulos.map((item) => (
            <FilaDeStock
              key={item.id}
              item={item}
              ocupada={inventario.ocupadas.includes(item.id)}
              abrir={(hoja) => setSeleccion({ id: item.id, hoja })}
              ajustar={(tipo) => {
                void ajusteRapido(item.id, { tipo, cantidad: 1 });
              }}
            />
          ))}
        </ul>
      ) : (
        !inventario.aviso && (
          <p className={`${panel} p-7 text-tinta-suave`}>
            {filtro
              ? 'No hay artículos agotados.'
              : 'Nada que controlar. Actívalo desde el producto, en Carta.'}
          </p>
        )
      )}
      {existencia &&
        (seleccion?.hoja === 'historial' ? (
          <HistorialDeMovimientos
            key={existencia.id}
            existencia={existencia}
            cerrar={() => setSeleccion(null)}
          />
        ) : (
          <HojaDeAjuste
            key={existencia.id}
            existencia={existencia}
            cerrar={() => setSeleccion(null)}
            ajustar={inventario.ajustar}
            historial={() => setSeleccion({ id: existencia.id, hoja: 'historial' })}
          />
        ))}
    </section>
  );
}

function FilaDeStock({
  item,
  ocupada,
  abrir,
  ajustar,
}: {
  item: ExistenciaControlada;
  ocupada: boolean;
  abrir: (hoja: 'ajuste' | 'historial') => void;
  ajustar: (tipo: 'entrada' | 'merma') => void;
}) {
  return (
    <li className={`${panel} grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center`}>
      <button
        type="button"
        aria-label={`Ajustar ${item.nombre}`}
        disabled={ocupada}
        onClick={() => abrir('ajuste')}
        className="flex min-w-0 items-center gap-3 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        <Miniatura foto={item.foto} nombre={item.nombre} />
        <span className="min-w-0">
          <span className="block truncate text-apoyo font-semibold">{item.nombre}</span>
          <span className="text-nota text-tinta-suave">
            {item.tipo === 'producto' ? 'Producto' : 'Topping'}
            {item.cantidad === 0 ? ' · Agotado' : ''}
          </span>
        </span>
        <span className="ml-auto px-2 font-display text-3xl tabular-nums">{item.cantidad}</span>
      </button>
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          aria-label={`Restar una unidad a ${item.nombre}`}
          title="Restar una unidad"
          className={`${botonSimple} !size-11 !px-0`}
          disabled={ocupada || item.cantidad === 0}
          onClick={() => ajustar('merma')}
        >
          <IconoMenos className="size-4" />
        </button>
        <button
          type="button"
          aria-label={`Sumar una unidad a ${item.nombre}`}
          title="Sumar una unidad"
          className={`${botonSimple} !size-11 !px-0`}
          disabled={ocupada}
          onClick={() => ajustar('entrada')}
        >
          <IconoMas className="size-4" />
        </button>
        <button
          type="button"
          aria-label={`Historial de ${item.nombre}`}
          onClick={() => abrir('historial')}
          className="min-h-11 rounded-full px-2 text-nota font-semibold text-marca-texto hover:bg-fondo"
        >
          Historial
        </button>
      </div>
    </li>
  );
}
