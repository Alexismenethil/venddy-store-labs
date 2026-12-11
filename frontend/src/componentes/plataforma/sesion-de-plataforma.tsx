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
import { ErrorDeLaApi } from '@/lib/api';
import {
  cerrarSesionDeOperador,
  consultarSesionDeOperador,
  ingresarOperador,
  type SesionDeOperador,
} from '@/lib/api-de-plataforma';

const CLAVE = 'venddy:plataforma';
type Estado =
  | { fase: 'restaurando' | 'sin-conexion' | 'ingreso' }
  | { fase: 'panel'; token: string; sesion: SesionDeOperador };

interface ContextoDeSesion {
  estado: Estado;
  entrar: (credencial: string) => Promise<void>;
  restaurar: () => Promise<void>;
  ejecutar: <T>(peticion: (token: string) => Promise<T>) => Promise<T>;
  salir: () => Promise<void>;
}

const Contexto = createContext<ContextoDeSesion | null>(null);
const sesionRechazada = (error: unknown) => error instanceof ErrorDeLaApi && error.estado === 401;

export function SesionDePlataforma({ children }: { children: ReactNode }) {
  const [estado, actualizar] = useState<Estado>({ fase: 'restaurando' });
  const revision = useRef(0);

  const borrar = useCallback(() => {
    revision.current++;
    guardar('sessionStorage', CLAVE, null);
    actualizar({ fase: 'ingreso' });
  }, []);

  const restaurar = useCallback(async () => {
    const inicio = ++revision.current;
    const token = leerGuardado<string | null>('sessionStorage', CLAVE, null);
    if (typeof token !== 'string' || !token) {
      borrar();
      return;
    }
    actualizar({ fase: 'restaurando' });
    try {
      const sesion = await consultarSesionDeOperador(token);
      if (inicio === revision.current) actualizar({ fase: 'panel', token, sesion });
    } catch (error) {
      if (inicio !== revision.current) return;
      if (sesionRechazada(error)) borrar();
      else actualizar({ fase: 'sin-conexion' });
    }
  }, [borrar]);

  useEffect(() => {
    void restaurar();
    return () => {
      revision.current++;
    };
  }, [restaurar]);

  async function entrar(credencial: string) {
    const inicio = ++revision.current;
    const { token, ...sesion } = await ingresarOperador(credencial);
    if (inicio !== revision.current) return;
    guardar('sessionStorage', CLAVE, token);
    actualizar({ fase: 'panel', token, sesion });
  }

  const token = estado.fase === 'panel' ? estado.token : null;
  const ejecutar = useCallback(
    async <T,>(peticion: (token: string) => Promise<T>): Promise<T> => {
      if (!token) throw new Error('Inicia sesión para continuar.');
      const inicio = revision.current;
      try {
        return await peticion(token);
      } catch (error) {
        if (inicio === revision.current && sesionRechazada(error)) borrar();
        throw error;
      }
    },
    [borrar, token],
  );

  async function salir() {
    try {
      await ejecutar(cerrarSesionDeOperador);
      borrar();
    } catch (error) {
      if (!sesionRechazada(error)) throw error;
    }
  }

  return (
    <Contexto.Provider value={{ estado, entrar, restaurar, ejecutar, salir }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSesionDePlataforma() {
  const sesion = useContext(Contexto);
  if (!sesion) throw new Error('El panel requiere una sesión de plataforma.');
  return sesion;
}
