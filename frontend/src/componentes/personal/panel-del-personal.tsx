'use client';

import { useEffect, useRef, useState } from 'react';
import { AsistenteDelPanel } from '@/componentes/asistente/asistente-del-panel';
import { CajaDelNegocio } from '@/componentes/caja/caja-del-negocio';
import { DisenoDelNegocio } from '@/componentes/catalogo/apariencia-de-la-carta';
import { CatalogoDelNegocio } from '@/componentes/catalogo/catalogo-del-negocio';
import { ClientesDelNegocio } from '@/componentes/clientes/clientes-del-negocio';
import { CocinaDelNegocio } from '@/componentes/cocina/cocina-del-negocio';
import { InicioDelNegocio } from '@/componentes/inicio/inicio-del-negocio';
import { InventarioDelNegocio } from '@/componentes/inventario/inventario-del-negocio';
import { ReportesDelNegocio } from '@/componentes/reportes/reportes-del-negocio';
import { IconoCaja, IconoCocina } from '@/componentes/ui/iconos';
import type { SesionDePersonal } from '@/lib/api';
import { unirClases } from '@/lib/clases';
import { EstacionesDelNegocioVista } from './estaciones-del-negocio';
import { MesasDelNegocio } from './mesas-del-negocio';
import {
  BarraInferior,
  BarraSuperior,
  HojaDeMas,
  MenuLateral,
  SECCIONES,
  type Seccion,
} from './navegacion-del-panel';
import { PersonalDelNegocio } from './personal-del-negocio';
import { mensajeDelPersonal, useSesionDelPersonal } from './sesion-del-personal';

type Persona = SesionDePersonal['persona'];

function useSeccionEnLaDireccion<T extends string>(permitidas: readonly T[], inicial: T) {
  const [seccion, setSeccion] = useState<T>(inicial);

  useEffect(() => {
    const pedida = new URLSearchParams(window.location.search).get('seccion');
    if (permitidas.includes(pedida as T)) setSeccion(pedida as T);
  }, [permitidas]);

  function ir(destino: T) {
    setSeccion(destino);
    const url = new URL(window.location.href);
    url.searchParams.set('seccion', destino);
    window.history.replaceState(window.history.state, '', url);
  }
  return [seccion, ir] as const;
}

export function PanelDelPersonal({ nombre, persona }: { nombre: string; persona: Persona }) {
  if (persona.rol === 'preparacion')
    return <CocinaDelNegocio nombre={nombre} persona={persona.nombre} />;
  if (persona.rol === 'caja') return <PanelDeCaja nombre={nombre} persona={persona} />;
  return <PanelDelAdministrador nombre={nombre} persona={persona} />;
}

const VISTAS_DE_CAJA = ['caja', 'cocina'] as const;

function PanelDeCaja({ nombre, persona }: { nombre: string; persona: Persona }) {
  const [vista, ir] = useSeccionEnLaDireccion(VISTAS_DE_CAJA, 'caja');
  const cambio = (
    <nav aria-label="Vistas de caja" className="flex justify-center py-2.5">
      <div className="inline-flex rounded-full bg-tinta/6 p-1">
        {VISTAS_DE_CAJA.map((id) => {
          const Icono = id === 'caja' ? IconoCaja : IconoCocina;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={vista === id}
              onClick={() => ir(id)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-apoyo font-semibold text-tinta-suave transition-[background-color,color,box-shadow] duration-300 ease-suave aria-pressed:bg-superficie aria-pressed:text-tinta aria-pressed:shadow-suave focus-visible:outline-2 focus-visible:outline-acento"
            >
              <Icono className="size-4" />
              {id === 'caja' ? 'Caja' : 'Cocina'}
            </button>
          );
        })}
      </div>
    </nav>
  );
  return vista === 'caja' ? (
    <CajaDelNegocio nombre={nombre} persona={persona.nombre} navegacion={cambio} />
  ) : (
    <CocinaDelNegocio nombre={nombre} persona={persona.nombre} navegacion={cambio} />
  );
}

const IDS = SECCIONES.map(({ id }) => id);
const OPERATIVAS: Seccion[] = ['cocina', 'caja'];

function PanelDelAdministrador({ nombre, persona }: { nombre: string; persona: Persona }) {
  const { salir } = useSesionDelPersonal();
  const [seccion, irA] = useSeccionEnLaDireccion(IDS, 'inicio');
  const [mas, setMas] = useState(false);
  const [aviso, setAviso] = useState('');
  const contenido = useRef<HTMLElement>(null);
  const botonDeMas = useRef<HTMLButtonElement | null>(null);
  const operativa = OPERATIVAS.includes(seccion);

  function ir(destino: Seccion) {
    irA(destino);
    if (contenido.current) contenido.current.scrollTop = 0;
  }

  function cerrarSesion() {
    void salir().catch((e) => setAviso(mensajeDelPersonal(e)));
  }

  return (
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <AsistenteDelPanel persona={persona.nombre} />
      <MenuLateral
        nombre={nombre}
        persona={persona}
        actual={seccion}
        ir={ir}
        salir={cerrarSesion}
      />
      <div className="flex h-dvh min-w-0 flex-col">
        <BarraSuperior nombre={nombre} persona={persona} />
        <main
          ref={contenido}
          aria-label={SECCIONES.find(({ id }) => id === seccion)?.nombre}
          className={unirClases(
            'min-h-0 flex-1',
            operativa
              ? 'flex flex-col overflow-y-auto lg:overflow-hidden'
              : 'resplandor overflow-y-auto',
          )}
        >
          {aviso && (
            <p
              role="alert"
              className="mx-margen mt-4 rounded-2xl bg-acento/12 px-4 py-3 text-apoyo"
            >
              {aviso}
            </p>
          )}
          {seccion === 'cocina' && (
            <CocinaDelNegocio nombre={nombre} persona={persona.nombre} incrustada />
          )}
          {seccion === 'caja' && (
            <CajaDelNegocio nombre={nombre} persona={persona.nombre} incrustada />
          )}
          {!operativa && (
            <div key={seccion} className="entra mx-auto max-w-6xl px-margen py-8 lg:px-10 lg:py-12">
              {seccion === 'inicio' && (
                <InicioDelNegocio nombre={nombre} persona={persona.nombre} ir={ir} />
              )}
              {seccion === 'carta' && <CatalogoDelNegocio />}
              {seccion === 'diseno' && <DisenoDelNegocio />}
              {seccion === 'stock' && <InventarioDelNegocio />}
              {seccion === 'clientes' && <ClientesDelNegocio />}
              {seccion === 'reportes' && <ReportesDelNegocio nombre={nombre} />}
              {seccion === 'mesas' && <MesasDelNegocio nombre={nombre} />}
              {seccion === 'personal' && <PersonalDelNegocio />}
              {seccion === 'estaciones' && <EstacionesDelNegocioVista />}
            </div>
          )}
        </main>
        <BarraInferior
          actual={seccion}
          ir={ir}
          abrirMas={(boton) => {
            botonDeMas.current = boton;
            setMas(true);
          }}
        />
      </div>
      {mas && (
        <HojaDeMas
          persona={persona}
          actual={seccion}
          ir={ir}
          salir={cerrarSesion}
          cerrar={() => {
            setMas(false);
            botonDeMas.current?.focus();
          }}
        />
      )}
    </div>
  );
}
