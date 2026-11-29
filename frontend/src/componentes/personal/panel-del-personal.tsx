'use client';

import { useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import type { SesionDePersonal } from '@/lib/api';
import { botonSimple, panel, roles } from './estilos';
import { MesasDelNegocio } from './mesas-del-negocio';
import { PersonalDelNegocio } from './personal-del-negocio';
import { mensajeDelPersonal, useSesionDelPersonal } from './sesion-del-personal';

export function PanelDelPersonal({
  nombre,
  persona,
}: {
  nombre: string;
  persona: SesionDePersonal['persona'];
}) {
  const { salir } = useSesionDelPersonal();
  const [vista, setVista] = useState<'mesas' | 'personal'>('mesas');
  const [aviso, setAviso] = useState('');
  const [cerrando, setCerrando] = useState(false);
  const administrador = persona.rol === 'administrador';

  async function cerrar() {
    setCerrando(true);
    try {
      await salir();
    } catch (e) {
      setAviso(mensajeDelPersonal(e));
    } finally {
      setCerrando(false);
    }
  }

  return (
    <main className="resplandor min-h-dvh px-margen pb-16">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-b border-linea py-5 sm:py-7">
        <div className="flex items-center gap-3 sm:gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-marca font-display text-2xl italic text-sobre-marca shadow-suave"
          >
            {inicial(nombre)}
          </span>
          <div>
            <p className="rotulo text-marca-texto">Personal</p>
            <h1 className="mt-0.5 font-display text-3xl sm:text-4xl">{nombre}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-20">
            <p className="text-apoyo font-semibold">{persona.nombre}</p>
            <p className="text-nota text-tinta-suave">{roles[persona.rol]}</p>
          </div>
          <button
            type="button"
            disabled={cerrando}
            className={botonSimple}
            onClick={() => {
              void cerrar();
            }}
          >
            {cerrando ? 'Cerrando…' : 'Cerrar sesión'}
          </button>
        </div>
      </header>
      <div className="mx-auto mt-7 max-w-6xl">
        {aviso && (
          <p role="status" className="mb-4 text-apoyo text-marca-texto">
            {aviso}
          </p>
        )}
        {administrador ? (
          <>
            <nav
              aria-label="Secciones del personal"
              className="mb-8 inline-flex gap-1 rounded-full border border-linea bg-superficie p-1 shadow-suave"
            >
              {(
                [
                  { id: 'mesas', nombre: 'Mesas' },
                  { id: 'personal', nombre: 'Personal' },
                ] as const
              ).map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  aria-pressed={opcion.id === vista}
                  onClick={() => setVista(opcion.id)}
                  className="min-h-11 rounded-full px-5 text-apoyo font-semibold text-tinta aria-pressed:bg-marca aria-pressed:text-sobre-marca"
                >
                  {opcion.nombre}
                </button>
              ))}
            </nav>
            {vista === 'mesas' ? <MesasDelNegocio nombre={nombre} /> : <PersonalDelNegocio />}
          </>
        ) : (
          <section className={`${panel} max-w-xl p-7`}>
            <h2 className="font-display text-3xl">{roles[persona.rol]}</h2>
            <p className="mt-2 text-apoyo text-tinta-suave">Tu sesión está activa.</p>
          </section>
        )}
      </div>
    </main>
  );
}
