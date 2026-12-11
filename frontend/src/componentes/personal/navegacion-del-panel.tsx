'use client';

import { type ComponentType, type SVGProps, useEffect, useRef } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import {
  IconoCaja,
  IconoCapas,
  IconoCarta,
  IconoCerrar,
  IconoCocina,
  IconoCorazon,
  IconoEquipo,
  IconoGrafico,
  IconoInicio,
  IconoLapiz,
  IconoMenu,
  IconoQr,
  IconoSalir,
  IconoStock,
} from '@/componentes/ui/iconos';
import type { SesionDePersonal } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { rutaDeCartaDelNegocio } from '@/lib/subdominio';
import { roles } from './estilos';
import { useSesionDelPersonal } from './sesion-del-personal';

type Icono = ComponentType<SVGProps<SVGSVGElement>>;

export const SECCIONES = [
  { id: 'inicio', nombre: 'Inicio', grupo: 'Hoy', Icono: IconoInicio },
  { id: 'cocina', nombre: 'Cocina', grupo: 'Operación', Icono: IconoCocina },
  { id: 'caja', nombre: 'Caja', grupo: 'Operación', Icono: IconoCaja },
  { id: 'carta', nombre: 'Carta', grupo: 'Carta', Icono: IconoCarta },
  { id: 'stock', nombre: 'Stock', grupo: 'Carta', Icono: IconoStock },
  { id: 'clientes', nombre: 'Clientes', grupo: 'Clientes y ventas', Icono: IconoCorazon },
  { id: 'reportes', nombre: 'Reportes', grupo: 'Clientes y ventas', Icono: IconoGrafico },
  { id: 'diseno', nombre: 'Diseño', grupo: 'Negocio', Icono: IconoLapiz },
  { id: 'mesas', nombre: 'Mesas', grupo: 'Negocio', Icono: IconoQr },
  { id: 'personal', nombre: 'Personal', grupo: 'Negocio', Icono: IconoEquipo },
  { id: 'estaciones', nombre: 'Estaciones', grupo: 'Negocio', Icono: IconoCapas },
] as const satisfies readonly { id: string; nombre: string; grupo: string; Icono: Icono }[];

export type Seccion = (typeof SECCIONES)[number]['id'];
const EN_LA_BARRA: Seccion[] = ['inicio', 'reportes', 'carta'];
const GRUPOS = [...new Set(SECCIONES.map(({ grupo }) => grupo))];

interface Navegacion {
  actual: Seccion;
  ir: (seccion: Seccion) => void;
}

type Persona = SesionDePersonal['persona'];

function Identidad({ nombre }: { nombre: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-11 shrink-0 place-items-center rounded-full border border-current/25 bg-current/10 font-display text-xl italic"
      >
        {inicial(nombre)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-display text-xl leading-tight">{nombre}</p>
        <p className="rotulo mt-0.5 opacity-60">Panel del negocio</p>
      </div>
    </div>
  );
}

export function MenuLateral({
  nombre,
  persona,
  actual,
  ir,
  salir,
}: Navegacion & { nombre: string; persona: Persona; salir: () => void }) {
  const { subdominio } = useSesionDelPersonal();
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-marca px-4 py-6 text-sobre-marca lg:flex">
      <div className="px-2">
        <Identidad nombre={nombre} />
      </div>
      <nav aria-label="Secciones del panel" className="mt-6 flex-1 space-y-5">
        {GRUPOS.map((grupo) => (
          <div key={grupo}>
            <p className="rotulo px-3 pb-1.5 text-sobre-marca/55">{grupo}</p>
            <ul className="space-y-0.5">
              {SECCIONES.filter((seccion) => seccion.grupo === grupo).map(
                ({ id, nombre: etiqueta, Icono }) => (
                  <li key={id}>
                    <button
                      type="button"
                      aria-current={id === actual ? 'page' : undefined}
                      onClick={() => ir(id)}
                      className="group flex h-10 w-full items-center gap-3 rounded-[0.85rem] px-3 text-apoyo font-semibold text-sobre-marca/80 transition-[background-color,color] duration-200 hover:bg-sobre-marca/10 hover:text-sobre-marca focus-visible:outline-2 focus-visible:outline-sobre-marca aria-[current=page]:bg-sobre-marca aria-[current=page]:text-marca aria-[current=page]:shadow-suave"
                    >
                      <Icono className="size-[1.1rem] shrink-0" />
                      {etiqueta}
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-6 rounded-[1.25rem] bg-sobre-marca/10 p-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-sobre-marca font-display text-lg italic text-marca"
          >
            {inicial(persona.nombre)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-apoyo font-semibold">{persona.nombre}</p>
            <p className="text-nota text-sobre-marca/70">{roles[persona.rol]}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          <a
            href={rutaDeCartaDelNegocio(subdominio)}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[0.8rem] bg-sobre-marca/10 text-nota font-semibold transition-colors hover:bg-sobre-marca/20 focus-visible:outline-2 focus-visible:outline-sobre-marca"
          >
            <IconoCarta className="size-3.5" />
            Ver la carta
          </a>
          <button
            type="button"
            onClick={salir}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[0.8rem] bg-sobre-marca/10 text-nota font-semibold transition-colors hover:bg-sobre-marca/20 focus-visible:outline-2 focus-visible:outline-sobre-marca"
          >
            <IconoSalir className="size-3.5" />
            Salir
          </button>
        </div>
      </div>
    </aside>
  );
}

export function BarraSuperior({ nombre, persona }: { nombre: string; persona: Persona }) {
  return (
    <header className="cristal z-20 flex shrink-0 items-center justify-between gap-3 border-b border-linea/70 px-4 py-2.5 text-tinta lg:hidden">
      <div className="min-w-0 text-marca-texto">
        <Identidad nombre={nombre} />
      </div>
      <span
        role="img"
        aria-label={`${persona.nombre}, ${roles[persona.rol]}`}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-marca font-display text-lg italic text-sobre-marca"
      >
        {inicial(persona.nombre)}
      </span>
    </header>
  );
}

export function BarraInferior({
  actual,
  ir,
  abrirMas,
}: Navegacion & { abrirMas: (boton: HTMLButtonElement) => void }) {
  const enMas = !EN_LA_BARRA.includes(actual);
  return (
    <nav
      aria-label="Secciones principales"
      className="cristal z-20 shrink-0 border-t border-linea/70 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {SECCIONES.filter(({ id }) => EN_LA_BARRA.includes(id)).map(({ id, nombre, Icono }) => (
          <li key={id}>
            <BotonDeBarra
              activo={id === actual}
              etiqueta={nombre}
              Icono={Icono}
              alPulsar={() => ir(id)}
            />
          </li>
        ))}
        <li>
          <BotonDeBarra
            activo={enMas}
            etiqueta="Más"
            Icono={IconoMenu}
            alPulsar={abrirMas}
            emergente
          />
        </li>
      </ul>
    </nav>
  );
}

function BotonDeBarra({
  activo,
  etiqueta,
  Icono,
  alPulsar,
  emergente = false,
}: {
  activo: boolean;
  etiqueta: string;
  Icono: Icono;
  alPulsar: (boton: HTMLButtonElement) => void;
  emergente?: boolean;
}) {
  return (
    <button
      type="button"
      aria-current={activo && !emergente ? 'page' : undefined}
      aria-haspopup={emergente ? 'dialog' : undefined}
      onClick={(e) => alPulsar(e.currentTarget)}
      className={unirClases(
        'group flex w-full flex-col items-center gap-1 rounded-2xl py-1.5 text-sello font-bold tracking-[0.08em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-acento',
        activo ? 'text-marca-texto' : 'text-tinta-suave',
      )}
    >
      <span
        className={unirClases(
          'grid h-8 w-14 place-items-center rounded-full transition-[background-color,scale] duration-300 ease-liquido group-active:scale-90',
          activo && 'bg-marca/12',
        )}
      >
        <Icono className="size-5" />
      </span>
      {etiqueta}
    </button>
  );
}

export function HojaDeMas({
  persona,
  actual,
  ir,
  cerrar,
  salir,
}: Navegacion & { persona: Persona; cerrar: () => void; salir: () => void }) {
  const hoja = useRef<HTMLDialogElement>(null);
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
      aria-labelledby="titulo-mas"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      className="hoja fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-superficie px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-tinta shadow-hoja backdrop:bg-noche/50 backdrop:backdrop-blur-[2px] lg:hidden"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-mas" className="font-display text-tema">
          Todo el panel
        </h2>
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar el menú"
          className="grid size-11 place-items-center rounded-full hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
        >
          <IconoCerrar className="size-5" />
        </button>
      </div>
      <nav aria-label="Todas las secciones" className="mt-4 space-y-5">
        {GRUPOS.map((grupo) => (
          <div key={grupo}>
            <p className="rotulo pb-2 text-marca-texto">{grupo}</p>
            <ul className="grid grid-cols-3 gap-2">
              {SECCIONES.filter((seccion) => seccion.grupo === grupo).map(
                ({ id, nombre, Icono }) => (
                  <li key={id}>
                    <button
                      type="button"
                      aria-current={id === actual ? 'page' : undefined}
                      onClick={() => {
                        ir(id);
                        cerrar();
                      }}
                      className="flex w-full flex-col items-center gap-2 rounded-[1.1rem] bg-fondo px-2 py-3.5 text-nota font-semibold text-tinta ring-1 ring-linea transition-[background-color,scale] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-acento aria-[current=page]:bg-marca aria-[current=page]:text-sobre-marca aria-[current=page]:ring-marca"
                    >
                      <Icono className="size-5" />
                      {nombre}
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-6 flex items-center gap-3 rounded-[1.25rem] bg-fondo p-3 ring-1 ring-linea">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-marca font-display text-lg italic text-sobre-marca"
        >
          {inicial(persona.nombre)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-apoyo font-semibold">{persona.nombre}</p>
          <p className="text-nota text-tinta-suave">{roles[persona.rol]}</p>
        </div>
        <button
          type="button"
          onClick={salir}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-nota font-semibold ring-1 ring-linea hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
        >
          <IconoSalir className="size-3.5" />
          Cerrar sesión
        </button>
      </div>
    </dialog>
  );
}
