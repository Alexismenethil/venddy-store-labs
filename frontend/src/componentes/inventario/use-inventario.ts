'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  type AjusteDeExistencia,
  ajustarExistencia,
  consultarExistencias,
  type ExistenciaControlada,
} from '@/lib/api-de-inventario';
import { ErrorDeLaApi } from '@/lib/cliente-http';

export function useInventario() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [existencias, setExistencias] = useState<ExistenciaControlada[]>([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');
  const [ocupadas, setOcupadas] = useState<string[]>([]);
  const operacionesEnCurso = useRef(new Set<string>());
  const claves = useRef(new Map<string, { firma: string; clave: string }>());
  const lectura = useRef(0);

  const cargar = useCallback(async () => {
    const turno = ++lectura.current;
    try {
      const lista = await ejecutar((token) => consultarExistencias(subdominio, token));
      if (turno === lectura.current) {
        setExistencias(lista);
        setAviso('');
      }
    } catch (e) {
      if (turno === lectura.current) setAviso(mensajeDelPersonal(e));
    } finally {
      if (turno === lectura.current) setCargando(false);
    }
  }, [ejecutar, subdominio]);

  useEffect(() => {
    void cargar();
    const reloj = setInterval(() => {
      void cargar();
    }, 25_000);
    return () => {
      clearInterval(reloj);
      lectura.current++;
    };
  }, [cargar]);

  async function ajustar(id: string, datos: AjusteDeExistencia) {
    if (operacionesEnCurso.current.has(id)) return;
    const firma = JSON.stringify(datos);
    const anterior = claves.current.get(id);
    const clave = anterior?.firma === firma ? anterior.clave : crypto.randomUUID();
    claves.current.set(id, { firma, clave });
    operacionesEnCurso.current.add(id);
    setOcupadas([...operacionesEnCurso.current]);
    lectura.current++;
    try {
      const resultado = await ejecutar((token) =>
        ajustarExistencia(subdominio, token, id, clave, datos),
      );
      claves.current.delete(id);
      lectura.current++;
      setExistencias((lista) =>
        lista.map((item) => (item.id === id ? { ...item, cantidad: resultado.cantidad } : item)),
      );
    } catch (error) {
      if (error instanceof ErrorDeLaApi && error.estado < 500) claves.current.delete(id);
      throw error;
    } finally {
      operacionesEnCurso.current.delete(id);
      setOcupadas([...operacionesEnCurso.current]);
    }
  }

  return { existencias, cargando, aviso, ocupadas, cargar, ajustar };
}
