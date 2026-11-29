'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { guardar, leerGuardado } from '@/componentes/pedido/almacenamiento';
import {
  cerrarSesionPersonal,
  consultarSesionPersonal,
  ErrorDeLaApi,
  iniciarSesionPersonal,
  type SesionDePersonal,
} from '@/lib/api';

type Estado =
  | { fase: 'restaurando' | 'ingreso' | 'sin-conexion' }
  | { fase: 'panel'; token: string; sesion: SesionDePersonal };

interface ContextoDeSesion {
  estado: Estado;
  subdominio: string;
  entrar: (id: string, pin: string) => Promise<void>;
  ejecutar: <T>(peticion: (token: string) => Promise<T>) => Promise<T>;
  salir: () => Promise<void>;
  restaurar: () => Promise<void>;
}

const Sesion = createContext<ContextoDeSesion | null>(null);

export function SesionDelPersonal({
  subdominio,
  children,
}: {
  subdominio: string;
  children: ReactNode;
}) {
  const clave = `venddy:sesion:${subdominio}`;
  const [estado, actualizar] = useState<Estado>({ fase: 'restaurando' });
  const revision = useRef(0);

  const borrar = useCallback(() => {
    revision.current++;
    guardar('sessionStorage', clave, null);
    actualizar({ fase: 'ingreso' });
  }, [clave]);

  const restaurar = useCallback(async () => {
    const ahora = ++revision.current;
    const token = leerGuardado<string | null>('sessionStorage', clave, null);
    if (!token) {
      actualizar({ fase: 'ingreso' });
      return;
    }
    try {
      const sesion = await consultarSesionPersonal(subdominio, token);
      if (ahora === revision.current) actualizar({ fase: 'panel', token, sesion });
    } catch (error) {
      if (ahora !== revision.current) return;
      if (error instanceof ErrorDeLaApi && error.estado === 401) borrar();
      else actualizar({ fase: 'sin-conexion' });
    }
  }, [borrar, clave, subdominio]);

  useEffect(() => {
    void restaurar();
    return () => {
      revision.current++;
    };
  }, [restaurar]);

  async function entrar(id: string, pin: string) {
    const ahora = ++revision.current;
    const { token, ...sesion } = await iniciarSesionPersonal(subdominio, id, pin);
    if (ahora !== revision.current) return;
    guardar('sessionStorage', clave, token);
    actualizar({ fase: 'panel', token, sesion });
  }

  const ejecutar = useCallback(
    async <T,>(peticion: (token: string) => Promise<T>): Promise<T> => {
      if (estado.fase !== 'panel') throw new Error('Inicia sesión para continuar.');
      const token = estado.token;
      try {
        return await peticion(token);
      } catch (error) {
        if (
          error instanceof ErrorDeLaApi &&
          error.estado === 401 &&
          leerGuardado<string>('sessionStorage', clave, token) === token
        )
          borrar();
        if (error instanceof ErrorDeLaApi && error.estado === 403) await restaurar();
        throw error;
      }
    },
    [estado, borrar, clave, restaurar],
  );

  async function salir() {
    try {
      await ejecutar((token) => cerrarSesionPersonal(subdominio, token));
    } catch (error) {
      if (!(error instanceof ErrorDeLaApi && error.estado === 401)) throw error;
    }
    borrar();
  }

  return (
    <Sesion.Provider value={{ estado, subdominio, entrar, ejecutar, salir, restaurar }}>
      {children}
    </Sesion.Provider>
  );
}

export function useSesionDelPersonal() {
  const sesion = useContext(Sesion);
  if (!sesion) throw new Error('El espacio requiere el contexto de sesión.');
  return sesion;
}

export function mensajeDelPersonal(error: unknown) {
  return error instanceof ErrorDeLaApi && error.problema?.detail
    ? error.problema.detail
    : 'No pudimos completar la operación. Intenta de nuevo.';
}
