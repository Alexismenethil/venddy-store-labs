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
import { useDespuesDe, useEsEscritorio } from '@/lib/use-despues-de';
import { BotonDeBusqueda } from './boton-de-busqueda';
import { CabeceraDeSeccion } from './cabecera-de-seccion';
import { EncabezadoDeLaCarta } from './encabezado-de-la-carta';
import { NavegacionDeSecciones } from './navegacion-de-secciones';
import { PortadaDeLaCarta } from './portada-de-la-carta';
import { RejillaDeSeccion } from './rejilla-de-seccion';
import './carta.css';

const HojaDeProducto = dynamic(
  () => import('./hoja-de-producto').then(({ HojaDeProducto }) => HojaDeProducto),
  { ssr: false },
);
const HojaDeBusqueda = dynamic(
  () => import('./hoja-de-busqueda').then(({ HojaDeBusqueda }) => HojaDeBusqueda),
  { ssr: false },
);
const HojaDelPedido = dynamic(
  () => import('@/componentes/pedido/hoja-del-pedido').then(({ HojaDelPedido }) => HojaDelPedido),
  { ssr: false },
);
const HojaDeLaCuenta = dynamic(
  () =>
    import('@/componentes/cuenta/hoja-de-la-cuenta').then(({ HojaDeLaCuenta }) => HojaDeLaCuenta),
  { ssr: false },
);

function ProductoEnLaUrl({ alCambiar }: { alCambiar: (id: string | null) => void }) {
  const id = useSearchParams().get('producto');
  useEffect(() => alCambiar(id), [alCambiar, id]);
  return null;
}

const enPantalla = (elemento: Element | null | undefined) => {
  const caja = elemento?.getBoundingClientRect();
  return Boolean(caja && caja.bottom > 0 && caja.top < window.innerHeight);
};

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
  const [buscando, setBuscando] = useState(false);
  const [origen, setOrigen] = useState<HTMLElement | null>(null);
  const idAnterior = useRef<string | null>(null);
  const tarjeta = useRef<HTMLButtonElement>(null);
  const [posicionDeLaTarjeta, recordarPosicion] = useState<number>();
  const asentado = useDespuesDe(24);
  const escritorio = useEsEscritorio();
  const productos = carta.secciones.flatMap((seccion) => seccion.productos);
  const abierto = productos.find((producto) => producto.id === idAbierto);
  const conFoto = carta.secciones.flatMap(({ nombre: seccion, productos }) =>
    productos.flatMap(({ id, nombre, foto }) => (foto ? [{ id, nombre, seccion, foto }] : [])),
  );
  const plato = conFoto.find(({ id }) => id === carta.platoDePortada) ?? conFoto[0];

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
      setOrigen(null);
    }
  }, [abierto, posicionDeLaTarjeta]);

  function abrir(id: string, boton: HTMLButtonElement) {
    const url = new URL(window.location.href);
    url.searchParams.set('producto', id);
    const foto = boton.closest('article')?.querySelector<HTMLElement>('[data-foto-plato]');
    setOrigen(enPantalla(foto) ? (foto ?? null) : null);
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

  function elegirDeLaBusqueda(id: string) {
    setBuscando(false);
    const boton = document.getElementById(`ver-producto-${id}`);
    if (boton instanceof HTMLButtonElement) abrir(id, boton);
  }

  function irASeccion(id: string) {
    setBuscando(false);
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() =>
      document
        .getElementById(`seccion-${id}`)
        ?.scrollIntoView({ block: 'start', behavior: reducido ? 'instant' : 'smooth' }),
    );
  }

  return (
    <TemaDeCarta
      tema={carta.tema}
      fotoDeFondo={carta.fotoDeFondo ?? undefined}
      className="min-h-dvh"
    >
      <EncabezadoDeLaCarta nombre={carta.negocio.nombre} />
      <main className="pb-36">
        <PortadaDeLaCarta nombre={carta.negocio.nombre} plato={plato}>
          <MesaDelQr mesa={pedido.mesa} />
        </PortadaDeLaCarta>
        <div id="carta" className="md:scroll-mt-16">
          <NavegacionDeSecciones
            secciones={carta.secciones}
            accion={asentado && !escritorio && <BotonDeLaCuenta />}
          />
          {carta.secciones.map((seccion, indice) => {
            const id = `seccion-${seccion.id}`;
            return (
              <section
                key={seccion.id}
                id={id}
                aria-labelledby={`${id}-titulo`}
                data-seccion-de-carta={seccion.id}
                data-numero={String(indice + 1).padStart(2, '0')}
                className={unirClases(
                  'cifra-de-agua relative isolate scroll-mt-16 overflow-hidden px-margen py-seccion md:scroll-mt-32',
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
                  <RejillaDeSeccion productos={seccion.productos} alElegir={abrir} />
                </div>
              </section>
            );
          })}
          {carta.secciones.length === 0 && (
            <p className="px-margen py-seccion text-center font-display text-tema">
              Pronto publicaremos nuestra carta.
            </p>
          )}
        </div>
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
          origen={origen}
          alAgregar={(linea) => {
            if (pedido.agregar(linea)) cerrar();
          }}
        />
      )}
      {productos.length > 0 && <BotonDeBusqueda alBuscar={() => setBuscando(true)} />}
      {buscando && (
        <HojaDeBusqueda
          secciones={carta.secciones}
          alCerrar={() => setBuscando(false)}
          alElegir={elegirDeLaBusqueda}
          alIrASeccion={irASeccion}
        />
      )}
      <BarraDelPedido />
      {pedido.hojaAbierta && <HojaDelPedido />}
      {cuenta.hojaAbierta && <HojaDeLaCuenta negocio={carta.negocio.nombre} />}
    </TemaDeCarta>
  );
}
