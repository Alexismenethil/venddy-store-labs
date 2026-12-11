'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { type CupoDeIa, textoDelCupo } from '@/componentes/asistente/cupo-de-ia';
import { botonMarca, panel } from '@/componentes/personal/estilos';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import { IconoChispa } from '@/componentes/ui/iconos';
import {
  consultarLectura,
  type LecturaConCupo,
  leerVentas,
  type PeriodoDelReporte,
} from '@/lib/api-de-reportes';

type Lectura = LecturaConCupo['lectura'];

export function TarjetaDeLectura({
  lectura,
  cupo,
  accion,
  children,
}: {
  lectura?: Lectura;
  cupo: CupoDeIa;
  accion?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="titulo-lectura" className={`${panel} grid gap-5 p-5 sm:p-7`}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-fondo text-marca-texto">
            <IconoChispa className="size-5" />
          </span>
          <div>
            <h3 id="titulo-lectura" className="font-display text-2xl leading-tight">
              Lectura con IA
            </h3>
            <p className="text-nota text-tinta-suave">{textoDelCupo(cupo)}</p>
          </div>
        </div>
        {accion}
      </header>
      {lectura && (
        <div className="grid gap-4 border-t border-linea pt-5">
          <p className="font-display text-[1.7rem] leading-tight text-balance">{lectura.titular}</p>
          <ul className="grid list-disc gap-2 pl-5 text-lectura marker:text-marca">
            {lectura.hallazgos.map((hallazgo) => (
              <li key={hallazgo}>{hallazgo}</li>
            ))}
          </ul>
          <p className="rounded-2xl bg-fondo px-4 py-3 text-lectura">
            <strong className="font-semibold">Sugerencia: </strong>
            {lectura.sugerencia}
          </p>
        </div>
      )}
      {children}
    </section>
  );
}

export function LecturaConIa({
  periodo,
  etiqueta = 'Leer este período',
}: {
  periodo: PeriodoDelReporte;
  etiqueta?: string;
}) {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [cupo, setCupo] = useState<CupoDeIa | null>(null);
  const [lectura, setLectura] = useState<Lectura>();
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    let visible = true;
    async function consultar() {
      try {
        const estado = await ejecutar((token) => consultarLectura(subdominio, token));
        if (visible && estado.disponible) setCupo(estado.cupo);
      } catch {
        if (visible) setCupo(null);
      }
    }
    void consultar();
    return () => {
      visible = false;
    };
  }, [ejecutar, subdominio]);

  if (!cupo) return null;

  async function leer() {
    setLeyendo(true);
    setAviso('');
    try {
      const resultado = await ejecutar((token) => leerVentas(subdominio, token, periodo));
      setLectura(resultado.lectura);
      setCupo(resultado.cupo);
    } catch (error) {
      setAviso(mensajeDelPersonal(error));
    } finally {
      setLeyendo(false);
    }
  }

  return (
    <TarjetaDeLectura
      lectura={lectura}
      cupo={cupo}
      accion={
        <button
          type="button"
          className={botonMarca}
          disabled={leyendo || cupo.quedan === 0}
          onClick={() => {
            void leer();
          }}
        >
          {leyendo ? 'Leyendo tus ventas…' : lectura ? 'Leer de nuevo' : etiqueta}
        </button>
      }
    >
      {aviso && (
        <p role="alert" className="text-apoyo text-marca-texto">
          {aviso}
        </p>
      )}
    </TarjetaDeLectura>
  );
}
