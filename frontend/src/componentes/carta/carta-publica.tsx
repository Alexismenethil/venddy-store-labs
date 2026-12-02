'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { BotonDeLaCuenta } from '@/componentes/cuenta/boton-de-la-cuenta';
import { CuentaDelCliente, useCuenta } from '@/componentes/cuenta/cuenta-del-cliente';
import { BarraDelPedido } from '@/componentes/pedido/barra-del-pedido';
import { MesaDelQr } from '@/componentes/pedido/mesa-del-qr';
import { PedidoDeLaPestana, usePedido } from '@/componentes/pedido/pedido-de-la-pestana';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import type { CartaPublica as DatosDeCarta } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { BuscadorDeLaCarta, buscarEnLaCarta } from './buscador-de-la-carta';
import { CabeceraDeCarta } from './cabecera-de-carta';
import { CabeceraDeSeccion } from './cabecera-de-seccion';
import { NavegacionDeSecciones } from './navegacion-de-secciones';
import { RejillaDeSeccion } from './rejilla-de-seccion';

const HojaDeProducto = dynamic(() =>
  import('./hoja-de-producto').then(({ HojaDeProducto }) => HojaDeProducto),
);
const HojaDelPedido = dynamic(() =>
  import('@/componentes/pedido/hoja-del-pedido').then(({ HojaDelPedido }) => HojaDelPedido),
);
const HojaDeLaCuenta = dynamic(() =>
  import('@/componentes/cuenta/hoja-de-la-cuenta').then(({ HojaDeLaCuenta }) => HojaDeLaCuenta),
);

function ProductoEnLaUrl({ alCambiar }: { alCambiar: (id: string | null) => void }) {
  const id = useSearchParams().get('producto');
  useEffect(() => alCambiar(id), [alCambiar, id]);
  return null;
}

export function CartaPublica({ carta }: { carta: DatosDeCarta }) {
  return (
    <CuentaDelCliente key={carta.negocio.subdominio} subdominio={carta.negocio.subdominio}>
      <PedidoDeLaPestana subdominio={carta.negocio.subdominio}>
        <CatalogoDeLaCarta carta={carta} />
      </PedidoDeLaPestana>
    </CuentaDelCliente>
  );
}

function CatalogoDeLaCarta({ carta }: { carta: DatosDeCarta }) {
  const pedido = usePedido();
  const cuenta = useCuenta();
  const [idAbierto, setIdAbierto] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const idAnterior = useRef<string | null>(null);
  const tarjeta = useRef<HTMLButtonElement>(null);
  const [posicionDeLaTarjeta, recordarPosicion] = useState<number>();
  const productos = carta.secciones.flatMap((seccion) => seccion.productos);
  const fotoPrioritaria = productos.find((producto) => producto.foto)?.id;
  const abierto = productos.find((producto) => producto.id === idAbierto);
  const buscando = busqueda.trim() !== '';
  const encontrados = buscando ? buscarEnLaCarta(productos, busqueda) : [];

  useEffect(() => {
    if (abierto) {
      idAnterior.current = abierto.id;
    } else if (idAnterior.current) {
      const boton =
        tarjeta.current ?? document.getElementById(`ver-producto-${idAnterior.current}`);
      boton?.focus({ preventScroll: Boolean(tarjeta.current) });
      if (posicionDeLaTarjeta !== undefined) {
        window.scrollTo({ top: posicionDeLaTarjeta, behavior: 'instant' });
        recordarPosicion(undefined);
      }
      tarjeta.current = null;
      idAnterior.current = null;
    }
  }, [abierto, posicionDeLaTarjeta]);

  function abrir(id: string, boton: HTMLButtonElement) {
    const url = new URL(window.location.href);
    url.searchParams.set('producto', id);
    tarjeta.current = boton;
    recordarPosicion(window.scrollY);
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
      <main className="pb-36">
        <CabeceraDeCarta nombre={carta.negocio.nombre} accion={<BotonDeLaCuenta />}>
          <MesaDelQr mesa={pedido.mesa} />
        </CabeceraDeCarta>
        {productos.length > 0 && <BuscadorDeLaCarta valor={busqueda} alCambiar={setBusqueda} />}
        {buscando ? (
          <section aria-labelledby="resultados-de-la-carta" className="px-margen pb-seccion">
            <div className="mx-auto max-w-6xl">
              <h2 id="resultados-de-la-carta" className="sr-only">
                Resultados de la búsqueda
              </h2>
              <p role="status" className="mb-6 text-center text-apoyo text-tinta-suave">
                {encontrados.length > 0
                  ? `${encontrados.length} ${encontrados.length === 1 ? 'producto' : 'productos'} con «${busqueda.trim()}»`
                  : `No encontramos «${busqueda.trim()}» en la carta.`}
              </p>
              {encontrados.length > 0 ? (
                <RejillaDeSeccion
                  productos={encontrados}
                  fotoPrioritaria={fotoPrioritaria}
                  alElegir={abrir}
                />
              ) : (
                <div className="grid justify-items-center gap-4 py-6 text-center">
                  <p className="max-w-sm font-display text-tema text-tinta">
                    Prueba con otra palabra o mira todo lo que preparamos.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBusqueda('')}
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-marca px-6 text-apoyo font-semibold text-sobre-marca shadow-media transition-transform duration-300 ease-liquido hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
                  >
                    Ver la carta completa
                  </button>
                </div>
              )}
            </div>
          </section>
        ) : (
          <NavegacionDeSecciones secciones={carta.secciones} />
        )}
        {!buscando &&
          carta.secciones.map((seccion, indice) => {
            const id = `seccion-${seccion.id}`;
            return (
              <section
                key={seccion.id}
                id={id}
                aria-labelledby={`${id}-titulo`}
                data-seccion-de-carta={seccion.id}
                data-numero={String(indice + 1).padStart(2, '0')}
                className={unirClases(
                  'cifra-de-agua relative isolate scroll-mt-16 overflow-hidden px-margen py-seccion',
                  indice % 2 === 1 && 'bg-tinta/3',
                )}
              >
                <div className="mx-auto max-w-6xl">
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
                </div>
              </section>
            );
          })}
        {carta.secciones.length === 0 && (
          <p className="px-margen py-seccion text-center font-display text-tema">
            Pronto publicaremos nuestra carta.
          </p>
        )}
      </main>
      <Suspense fallback={null}>
        <ProductoEnLaUrl alCambiar={setIdAbierto} />
      </Suspense>
      {abierto && (
        <HojaDeProducto
          key={abierto.id}
          producto={abierto}
          alCerrar={cerrar}
          posicionDeLaCarta={posicionDeLaTarjeta}
          alAgregar={(linea) => {
            if (pedido.agregar(linea)) cerrar();
          }}
        />
      )}
      <BarraDelPedido />
      {pedido.hojaAbierta && <HojaDelPedido />}
      {cuenta.hojaAbierta && <HojaDeLaCuenta negocio={carta.negocio.nombre} />}
    </TemaDeCarta>
  );
}
