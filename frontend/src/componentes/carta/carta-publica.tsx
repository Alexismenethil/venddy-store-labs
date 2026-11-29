'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import type { CartaPublica as DatosDeCarta } from '@/lib/api';
import { CabeceraDeSeccion } from './cabecera-de-seccion';
import { HojaDeProducto } from './hoja-de-producto';
import { NavegacionDeSecciones } from './navegacion-de-secciones';
import { RejillaDeSeccion } from './rejilla-de-seccion';

function ProductoEnLaUrl({ alCambiar }: { alCambiar: (id: string | null) => void }) {
  const id = useSearchParams().get('producto');
  useEffect(() => alCambiar(id), [alCambiar, id]);
  return null;
}

export function CartaPublica({ carta }: { carta: DatosDeCarta }) {
  const [idAbierto, setIdAbierto] = useState<string | null>(null);
  const idAnterior = useRef<string | null>(null);
  const tarjeta = useRef<HTMLButtonElement>(null);
  const productos = carta.secciones.flatMap((seccion) => seccion.productos);
  const fotoPrioritaria = productos.find((producto) => producto.foto)?.id;
  const abierto = productos.find((producto) => producto.id === idAbierto);

  useEffect(() => {
    if (abierto) {
      idAnterior.current = abierto.id;
    } else if (idAnterior.current) {
      const boton =
        tarjeta.current ?? document.getElementById(`ver-producto-${idAnterior.current}`);
      boton?.focus({ preventScroll: Boolean(tarjeta.current) });
      tarjeta.current = null;
      idAnterior.current = null;
    }
  }, [abierto]);

  function abrir(id: string, boton: HTMLButtonElement) {
    const url = new URL(window.location.href);
    url.searchParams.set('producto', id);
    tarjeta.current = boton;
    window.history.pushState({ hojaDeCarta: id }, '', url);
  }

  function cerrar() {
    if (window.history.state?.hojaDeCarta === idAbierto) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('producto');
    window.history.replaceState(null, '', url);
  }

  return (
    <TemaDeCarta
      tema={carta.tema}
      fotoDeFondo={carta.fotoDeFondo ?? undefined}
      className="min-h-dvh"
    >
      <main className="mx-auto max-w-6xl pb-16">
        <header className="px-5 pt-11 pb-7 text-center sm:pt-16">
          <h1 className="font-display text-5xl leading-tight text-balance sm:text-7xl">
            {carta.negocio.nombre}
          </h1>
        </header>
        <NavegacionDeSecciones secciones={carta.secciones} />
        <div className="space-y-12 px-5 pt-8 sm:px-8 sm:pt-10">
          {carta.secciones.map((seccion, indice) => {
            const id = `seccion-${seccion.id}`;
            return (
              <section
                key={seccion.id}
                id={id}
                aria-labelledby={`${id}-titulo`}
                data-seccion-de-carta={seccion.id}
                className="scroll-mt-22"
              >
                <CabeceraDeSeccion
                  id={`${id}-titulo`}
                  nombre={seccion.nombre}
                  numero={indice + 1}
                  cantidad={seccion.productos.length}
                />
                <RejillaDeSeccion
                  productos={seccion.productos}
                  fotoPrioritaria={fotoPrioritaria}
                  alElegir={abrir}
                />
              </section>
            );
          })}
          {carta.secciones.length === 0 && (
            <p className="text-center">Pronto publicaremos nuestra carta.</p>
          )}
        </div>
      </main>
      <Suspense fallback={null}>
        <ProductoEnLaUrl alCambiar={setIdAbierto} />
      </Suspense>
      {abierto && <HojaDeProducto key={abierto.id} producto={abierto} alCerrar={cerrar} />}
    </TemaDeCarta>
  );
}
