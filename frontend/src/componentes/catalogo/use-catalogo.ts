'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import { type CatalogoAdministrado, consultarCatalogo } from '@/lib/api-de-catalogo';

export type EjecutarCatalogo = <T>(
  accion: (subdominio: string, token: string) => Promise<T>,
) => Promise<T>;

export function useCatalogo() {
  const { ejecutar, subdominio } = useSesionDelPersonal();
  const [datos, setDatos] = useState<CatalogoAdministrado | null>(null);
  const [aviso, setAviso] = useState('');
  const turno = useRef(0);
  const operar: EjecutarCatalogo = useCallback(
    (accion) => ejecutar((token) => accion(subdominio, token)),
    [ejecutar, subdominio],
  );
  const cargar = useCallback(async () => {
    const revision = ++turno.current;
    try {
      const nuevo = await operar(consultarCatalogo);
      if (revision === turno.current) {
        setDatos(nuevo);
        setAviso('');
      }
      return nuevo;
    } catch (error) {
      if (revision === turno.current) setAviso(mensajeDelPersonal(error));
      return null;
    }
  }, [operar]);

  useEffect(() => {
    void cargar();
    return () => {
      turno.current++;
    };
  }, [cargar]);

  return { datos, aviso, cargar, operar };
}
