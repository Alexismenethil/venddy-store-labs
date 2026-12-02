'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  consultarReporte,
  descargarReporte,
  type PeriodoDelReporte,
  type ReporteDeVentas,
} from '@/lib/api-de-reportes';
import {
  desplazar,
  type Eleccion,
  type Escala,
  fechaDeHoy,
  periodoDe,
  puedeAvanzar,
} from './fechas';

interface Seleccion {
  eleccion: Eleccion;
  ancla: string;
  periodo: PeriodoDelReporte;
}

function guardarArchivo(nombre: string, archivo: Blob) {
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const primeroDe = (ancla: string, hoy: string) => (ancla > hoy ? hoy : ancla);

export function useReporte() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [seleccion, setSeleccion] = useState<Seleccion>(() => {
    const hoy = fechaDeHoy();
    return { eleccion: 'dia', ancla: hoy, periodo: periodoDe('dia', hoy, hoy) };
  });
  const [reporte, setReporte] = useState<ReporteDeVentas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const [descargando, setDescargando] = useState(false);
  const [avisoDeDescarga, setAvisoDeDescarga] = useState('');
  const lectura = useRef(0);

  const cargar = useCallback(
    async (periodo: PeriodoDelReporte) => {
      const turno = ++lectura.current;
      setCargando(true);
      try {
        const nuevo = await ejecutar((token) => consultarReporte(subdominio, token, periodo));
        if (turno === lectura.current) {
          setReporte(nuevo);
          setAviso('');
        }
      } catch (e) {
        if (turno === lectura.current) setAviso(mensajeDelPersonal(e));
      } finally {
        if (turno === lectura.current) setCargando(false);
      }
    },
    [ejecutar, subdominio],
  );

  useEffect(() => {
    void cargar(seleccion.periodo);
    return () => {
      lectura.current++;
    };
  }, [cargar, seleccion]);

  function elegirEscala(escala: Escala) {
    const hoy = fechaDeHoy();
    const ancla = seleccion.eleccion === 'rango' ? hoy : primeroDe(seleccion.ancla, hoy);
    setAvisoDeDescarga('');
    setSeleccion({ eleccion: escala, ancla, periodo: periodoDe(escala, ancla, hoy) });
  }

  function mover(pasos: number) {
    const { eleccion } = seleccion;
    if (eleccion === 'rango') return;
    const ancla = desplazar(eleccion, seleccion.ancla, pasos);
    setAvisoDeDescarga('');
    setSeleccion({ eleccion, ancla, periodo: periodoDe(eleccion, ancla) });
  }

  function elegirRango(periodo: PeriodoDelReporte) {
    setAvisoDeDescarga('');
    setSeleccion({ eleccion: 'rango', ancla: periodo.hasta, periodo });
  }

  async function descargar() {
    if (!reporte) return;
    setDescargando(true);
    setAvisoDeDescarga('');
    try {
      const { desde, hasta } = reporte;
      const { nombre, archivo } = await ejecutar((token) =>
        descargarReporte(subdominio, token, { desde, hasta }),
      );
      guardarArchivo(nombre, archivo);
    } catch (e) {
      setAvisoDeDescarga(mensajeDelPersonal(e));
    } finally {
      setDescargando(false);
    }
  }

  return {
    ...seleccion,
    reporte,
    cargando,
    aviso,
    descargando,
    avisoDeDescarga,
    elegirEscala,
    elegirRango,
    mover,
    puedeAvanzar:
      seleccion.eleccion !== 'rango' && puedeAvanzar(seleccion.eleccion, seleccion.ancla),
    descargar,
    actualizar: () => cargar(seleccion.periodo),
  };
}
