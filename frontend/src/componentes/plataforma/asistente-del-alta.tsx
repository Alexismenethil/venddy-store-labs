'use client';

import { type FormEvent, useEffect, useId, useState } from 'react';
import { type CupoDeIa, textoDelCupo } from '@/componentes/asistente/cupo-de-ia';
import { botonSimple, campo } from '@/componentes/personal/estilos';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { IconoChispa } from '@/componentes/ui/iconos';
import {
  consultarAsistenteDelOperador,
  type PropuestaDeNegocio,
  proponerNegocio,
} from '@/lib/api-de-plataforma';
import { useSesionDePlataforma } from './sesion-de-plataforma';

export function resumenDeLaCarta({ secciones }: Pick<PropuestaDeNegocio, 'secciones'>) {
  const productos = secciones.reduce((total, { productos }) => total + productos.length, 0);
  return `${secciones.map(({ nombre }) => nombre).join(' · ')} · ${productos} productos`;
}

export function AsistenteDelAlta({
  propuesta,
  alProponer,
  alQuitar,
}: {
  propuesta?: PropuestaDeNegocio;
  alProponer: (propuesta: PropuestaDeNegocio) => void;
  alQuitar: () => void;
}) {
  const { ejecutar } = useSesionDePlataforma();
  const id = useId();
  const [cupo, setCupo] = useState<CupoDeIa | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [pendiente, setPendiente] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let visible = true;
    async function consultar() {
      try {
        const estado = await ejecutar(consultarAsistenteDelOperador);
        if (visible && estado.disponible) setCupo(estado.cupo);
      } catch {
        if (visible) setCupo(null);
      }
    }
    void consultar();
    return () => {
      visible = false;
    };
  }, [ejecutar]);

  if (!cupo) return null;

  async function proponer(evento: FormEvent) {
    evento.preventDefault();
    const texto = descripcion.trim();
    if (texto.length < 10) {
      setAviso('Describe el negocio en al menos 10 caracteres.');
      return;
    }
    setPendiente(true);
    setAviso('');
    try {
      const resultado = await ejecutar((token) => proponerNegocio(token, texto));
      setCupo(resultado.cupo);
      alProponer(resultado.propuesta);
    } catch (error) {
      setAviso(mensajeDelPersonal(error));
    } finally {
      setPendiente(false);
    }
  }

  return (
    <div className="grid gap-3 rounded-2xl bg-fondo p-4" aria-busy={pendiente}>
      <label htmlFor={`${id}-descripcion`} className="flex items-center gap-2 font-semibold">
        <IconoChispa className="size-4 text-marca-texto" />
        Llenar con IA
      </label>
      {propuesta ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-apoyo">
          <p>
            Con su carta: <span className="text-tinta-suave">{resumenDeLaCarta(propuesta)}</span>
          </p>
          <button type="button" className="font-semibold underline" onClick={alQuitar}>
            Quitar carta
          </button>
        </div>
      ) : (
        <>
          <textarea
            id={`${id}-descripcion`}
            className={`${campo} min-h-20 resize-none bg-superficie`}
            value={descripcion}
            maxLength={500}
            placeholder="Cafetería en Barranco con postres caseros y sánguches"
            onChange={(evento) => {
              setDescripcion(evento.target.value);
              setAviso('');
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-nota text-tinta-suave">{textoDelCupo(cupo)}</span>
            <button
              type="button"
              className={botonSimple}
              disabled={pendiente || cupo.quedan === 0}
              onClick={(evento) => void proponer(evento)}
            >
              {pendiente ? 'Pensando…' : 'Proponer'}
            </button>
          </div>
        </>
      )}
      {aviso && (
        <p role="alert" className="text-apoyo text-marca-texto">
          {aviso}
        </p>
      )}
    </div>
  );
}
