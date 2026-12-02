'use client';

import { IconoBuscar, IconoCerrar } from '@/componentes/ui/iconos';
import type { ProductoDeCarta } from '@/lib/api';

export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-PE').trim();

export function buscarEnLaCarta(productos: ProductoDeCarta[], texto: string) {
  const buscado = normalizar(texto);
  if (!buscado) return productos;
  return productos.filter((producto) =>
    normalizar(`${producto.nombre} ${producto.descripcion ?? ''}`).includes(buscado),
  );
}

export function BuscadorDeLaCarta({
  valor,
  alCambiar,
}: {
  valor: string;
  alCambiar: (valor: string) => void;
}) {
  return (
    <search className="px-margen pt-2 pb-5">
      <label className="group mx-auto flex h-13 max-w-xl items-center gap-3 rounded-full bg-superficie pr-2 pl-5 shadow-suave ring-1 ring-linea transition-shadow duration-300 focus-within:shadow-media focus-within:ring-2 focus-within:ring-acento">
        <IconoBuscar className="size-5 shrink-0 text-tinta-suave transition-colors group-focus-within:text-acento" />
        <span className="sr-only">Buscar en la carta</span>
        <input
          type="search"
          value={valor}
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Busca un plato, un sabor, una bebida…"
          onChange={(evento) => alCambiar(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') alCambiar('');
          }}
          className="min-w-0 flex-1 bg-transparent text-lectura text-tinta outline-none placeholder:text-tinta-suave/75 [&::-webkit-search-cancel-button]:hidden"
        />
        {valor && (
          <button
            type="button"
            aria-label="Borrar la búsqueda"
            onClick={() => alCambiar('')}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-tinta/6 text-tinta transition-colors hover:bg-tinta/10 focus-visible:outline-2 focus-visible:outline-acento"
          >
            <IconoCerrar className="size-4" />
          </button>
        )}
      </label>
    </search>
  );
}
