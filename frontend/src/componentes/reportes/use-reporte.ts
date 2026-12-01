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
import { type Atajo, periodoDelAtajo } from './fechas';

export type Eleccion = Atajo | 'rango';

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

export function useReporte() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [seleccion, setSeleccion] = useState<{ eleccion: Eleccion; periodo: PeriodoDelReporte }>(
    () => ({ eleccion: 'hoy', periodo: periodoDelAtajo('hoy') }),
  );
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

  function elegir(eleccion: Eleccion, periodo: PeriodoDelReporte) {
    setAvisoDeDescarga('');
    setSeleccion({ eleccion, periodo });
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
    elegir,
    descargar,
    actualizar: () => cargar(seleccion.periodo),
  };
}
