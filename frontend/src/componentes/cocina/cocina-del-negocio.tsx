'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { guardar, leerGuardado } from '@/componentes/pedido/almacenamiento';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import { IconoCocina, IconoDespacho } from '@/componentes/ui/iconos';
import type { ComandaDeCocina } from '@/lib/api';
import { AvisoParaDeshacer } from './aviso-para-deshacer';
import { BarraDeCocina } from './barra-de-cocina';
import { Comanda } from './comanda';
import { Despacho } from './despacho';
import { esperaDeComanda } from './estado-del-tablero';
import { tocarCampanilla, tocarDemora } from './sonido';
import { usePantallaActiva } from './use-pantalla-activa';
import { useSonidoDeCocina } from './use-sonido-de-cocina';
import { useTablero } from './use-tablero';
import './cocina.css';

export function CocinaDelNegocio({
  nombre,
  persona,
  navegacion,
  incrustada = false,
}: {
  nombre: string;
  persona: string;
  navegacion?: ReactNode;
  incrustada?: boolean;
}) {
  const { subdominio, salir } = useSesionDelPersonal();
  const Marco = incrustada ? 'div' : 'main';
  const {
    tablero,
    anulacion,
    ahora,
    canal,
    problemaDeLectura,
    problemaDeOperacion,
    leer,
    anotar,
    registrarVistas,
  } = useTablero();
  const clave = `venddy:cocina:${subdominio}`;
  const [filtro, setFiltro] = useState('');
  const { sonido, alternarSonido } = useSonidoDeCocina(clave);
  const [despachoAbierto, setDespachoAbierto] = useState(false);
  const [ultimo, setUltimo] = useState<ComandaDeCocina | null>(null);
  const [saliendo, setSaliendo] = useState<ComandaDeCocina | null>(null);
  const [llegadas, setLlegadas] = useState<Map<string, number>>(new Map());
  const [anuncios, setAnuncios] = useState<ComandaDeCocina[]>([]);
  const [problemaAlSalir, setProblemaAlSalir] = useState('');
  const conocidos = useRef<Set<string> | null>(null);
  const advertidas = useRef(new Set<string>());
  const volver = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const volar = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  usePantallaActiva();
  useEffect(() => {
    setFiltro(leerGuardado('localStorage', `${clave}:estacion`, ''));
    return () => {
      clearTimeout(volver.current);
      clearTimeout(volar.current);
    };
  }, [clave]);

  const estaciones = tablero?.estaciones ?? [];
  const filtroActivo = estaciones.some(({ id }) => id === filtro) ? filtro : '';
  const visibles =
    tablero?.comandas.filter(({ estacionId }) => !filtroActivo || estacionId === filtroActivo) ??
    [];
  const cola = visibles.filter(({ estado }) => estado === 'pendiente');
  const listas = visibles
    .filter(({ estado }) => estado === 'lista')
    .sort((a, b) => (b.listaEn ?? '').localeCompare(a.listaEn ?? ''));
  const enCola = new Set(cola.map(({ pedidoId }) => pedidoId)).size;
  const despachadas = new Set(listas.map(({ pedidoId }) => pedidoId)).size;

  useEffect(() => {
    if (!tablero || document.visibilityState !== 'visible') return;
    const mostradas = tablero.comandas.filter(
      ({ estacionId }) => !filtroActivo || estacionId === filtroActivo,
    );
    const nuevas = conocidos.current
      ? mostradas.filter(({ id, estado }) => estado === 'pendiente' && !conocidos.current?.has(id))
      : [];
    const ids = conocidos.current ?? new Set<string>();
    for (const { id } of tablero.comandas) ids.add(id);
    conocidos.current = ids;
    if (nuevas.length > 0) {
      setLlegadas(
        (anteriores) =>
          new Map([...anteriores, ...nuevas.map(({ id }) => [id, ahora + 10_000] as const)]),
      );
      setAnuncios(nuevas);
      if (sonido) tocarCampanilla();
    }
    void registrarVistas(mostradas);
  }, [tablero, filtroActivo, ahora, sonido, registrarVistas]);

  useEffect(() => {
    if (!sonido || document.visibilityState !== 'visible') return;
    const demoradas = cola.filter(
      (comanda) => !advertidas.current.has(comanda.id) && esperaDeComanda(comanda, ahora) >= 12,
    );
    if (demoradas.length > 0) {
      for (const { id } of demoradas) advertidas.current.add(id);
      tocarDemora();
    }
  }, [cola, ahora, sonido]);

  function estado(comanda: ComandaDeCocina, destino: ComandaDeCocina['estado']) {
    anotar({
      tipo: 'comanda',
      id: comanda.id,
      estado: destino,
      tiempo: new Date(ahora).toISOString(),
    });
  }

  function terminar(comanda: ComandaDeCocina) {
    clearTimeout(volver.current);
    clearTimeout(volar.current);
    setSaliendo(comanda);
    setUltimo(comanda);
    estado(comanda, 'lista');
    volver.current = setTimeout(() => setUltimo(null), 8_000);
    volar.current = setTimeout(() => setSaliendo(null), 400);
  }

  function devolver(comanda: ComandaDeCocina) {
    estado(comanda, 'pendiente');
    if (ultimo?.id === comanda.id) {
      setUltimo(null);
      setSaliendo(null);
      clearTimeout(volver.current);
      clearTimeout(volar.current);
    }
  }

  function entregar(id: string) {
    anotar({ tipo: 'entrega', id });
  }
  const error = problemaDeOperacion || problemaAlSalir || problemaDeLectura;
  const enPantalla =
    saliendo && !cola.some(({ id }) => id === saliendo.id)
      ? [...cola, saliendo].sort(
          (a, b) => a.creadaEn.localeCompare(b.creadaEn) || a.id.localeCompare(b.id),
        )
      : cola;

  return (
    <Marco
      className={`cocina-lienzo flex flex-col overflow-hidden ${incrustada ? 'h-full min-h-0' : 'h-dvh'}`}
    >
      <BarraDeCocina
        nombre={nombre}
        persona={persona}
        ahora={ahora}
        canal={canal}
        estaciones={estaciones}
        filtro={filtroActivo}
        cambiarFiltro={(id) => {
          setFiltro(id);
          guardar('localStorage', `${clave}:estacion`, id);
        }}
        sonido={sonido}
        alternarSonido={() => {
          void alternarSonido();
        }}
        aperturaDespacho={() => setDespachoAbierto(true)}
        despachadas={despachadas}
        salir={
          incrustada
            ? undefined
            : () => {
                void salir().catch((e) => setProblemaAlSalir(mensajeDelPersonal(e)));
              }
        }
      />
      {navegacion && (
        <div className="cocina-navegacion shrink-0 px-4 sm:px-8">
          <div className="mx-auto max-w-[96rem]">{navegacion}</div>
        </div>
      )}
      <div className="mx-auto flex w-full min-h-0 max-w-[100rem] flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 px-4 pb-3 pt-4 sm:px-8 sm:pt-6">
          <h2 id="cola-cocina" className="font-display text-3xl leading-none sm:text-4xl">
            En cola
          </h2>
          <p className="text-apoyo font-semibold tabular-nums text-tinta-suave">
            <strong className="text-marca-texto">{enCola}</strong>{' '}
            {enCola === 1 ? 'pedido' : 'pedidos'} en cola{' '}
            <span className="mx-1 text-marca-texto">·</span> {despachadas}{' '}
            {despachadas === 1 ? 'despachado' : 'despachados'}
          </p>
        </div>
        {error && (
          <div
            role="alert"
            className="mx-4 mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-linea bg-superficie px-4 py-2 text-apoyo sm:mx-8"
          >
            <p>{error}</p>
            <button
              type="button"
              className="min-h-11 px-2 font-bold text-marca-texto underline"
              onClick={() => {
                void leer();
              }}
            >
              Actualizar tablero
            </button>
          </div>
        )}
        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
          <section
            aria-labelledby="cola-cocina"
            className="cocina-cola min-h-0 min-w-0 overflow-y-auto overscroll-contain px-4 pb-24 pt-1 sm:px-8"
            aria-busy={!tablero && !error}
          >
            {!tablero && !error && (
              <div role="status" aria-label="Cargando comandas" className="cocina-papeles">
                <span />
                <span />
              </div>
            )}
            {tablero && enPantalla.length === 0 && (
              <div className="cocina-vacio grid min-h-full place-content-center justify-items-center px-4 pb-10 text-center">
                <span className="mb-5 grid size-24 place-items-center rounded-full border border-linea bg-superficie text-marca-texto shadow-suave">
                  <IconoCocina className="size-11" />
                </span>
                <h3 className="font-display text-4xl">Todo al día</h3>
                <p className="mt-2 max-w-xs text-apoyo text-tinta-suave">
                  {estaciones.length > 0
                    ? 'Los pedidos nuevos aparecerán aquí.'
                    : 'Todavía no tienes estaciones asignadas.'}
                </p>
              </div>
            )}
            <div className="cocina-tiquets">
              {enPantalla.map((comanda) => (
                <Comanda
                  key={comanda.id}
                  comanda={comanda}
                  nombre={nombre}
                  estacion={estaciones.find(({ id }) => id === comanda.estacionId)?.nombre}
                  ahora={ahora}
                  nueva={(llegadas.get(comanda.id) ?? 0) > ahora}
                  saliendo={saliendo?.id === comanda.id}
                  alListo={() => terminar(comanda)}
                />
              ))}
            </div>
          </section>
          <aside
            aria-label="Despacho"
            className="cocina-despacho hidden min-h-0 overflow-y-auto overscroll-contain border-l border-linea px-4 pb-8 lg:block"
          >
            <div className="cocina-despacho-cabecera flex items-center gap-2 py-3">
              <IconoDespacho className="size-5 text-marca-texto" />
              <h2 className="rotulo flex-1">Despacho</h2>
              <span className="rounded-full border border-linea bg-superficie px-2.5 py-1 text-nota font-bold tabular-nums">
                {despachadas}
              </span>
            </div>
            <Despacho listas={listas} entregar={entregar} devolver={devolver} />
          </aside>
        </div>
      </div>
      <div className="sr-only" aria-live="polite">
        {anuncios.map(({ id, numero, mesa }) => (
          <span key={id}>
            Comanda {numero}, {mesa}.{' '}
          </span>
        ))}
      </div>
      {anulacion && conocidos.current?.has(anulacion.comandaId) && (
        <p
          role="alert"
          className="fixed inset-x-4 bottom-24 z-20 mx-auto max-w-md rounded-2xl bg-[#fddadc] px-5 py-3 text-apoyo font-bold text-[#8b1b2d] shadow-hoja"
        >
          Pedido N.º {anulacion.numero} anulado. No lo prepares.
        </p>
      )}
      {ultimo && (
        <AvisoParaDeshacer
          key={ultimo.id}
          numero={ultimo.numero}
          deshacer={() => devolver(ultimo)}
        />
      )}
      {despachoAbierto && (
        <HojaDelPersonal titulo="Despacho" alCerrar={() => setDespachoAbierto(false)}>
          <Despacho listas={listas} entregar={entregar} devolver={devolver} />
        </HojaDelPersonal>
      )}
    </Marco>
  );
}
