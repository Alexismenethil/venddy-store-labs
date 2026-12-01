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
  type AccesoDeClientes,
  type ClienteDeLaCuenta,
  cerrarSesionDeCliente,
  consultarAccesoDeClientes,
  consultarSesionDeCliente,
  ingresarCliente,
} from '@/lib/api-de-clientes';

export interface SesionDeLaCuenta {
  token: string;
  cliente: ClienteDeLaCuenta;
  venceEn: string;
}

interface Cuenta {
  subdominio: string;
  acceso: AccesoDeClientes | undefined;
  sesion: SesionDeLaCuenta | null;
  ingresando: boolean;
  aviso: string;
  ingresar: (credencial: string) => Promise<void>;
  salir: () => Promise<void>;
  olvidar: () => void;
  hojaAbierta: boolean;
  abrirHoja: (boton: HTMLButtonElement) => void;
  cerrarHoja: () => void;
}

const Contexto = createContext<Cuenta | null>(null);

const vigente = (sesion: SesionDeLaCuenta | null) =>
  sesion && Date.parse(sesion.venceEn) > Date.now() ? sesion : null;

export function CuentaDelCliente({
  subdominio,
  children,
}: {
  subdominio: string;
  children: ReactNode;
}) {
  const clave = `venddy:cliente:${subdominio}`;
  const [acceso, setAcceso] = useState<AccesoDeClientes>();
  const [sesion, setSesion] = useState<SesionDeLaCuenta | null>(null);
  const [ingresando, setIngresando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const boton = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let vivo = true;
    consultarAccesoDeClientes(subdominio)
      .then((datos) => vivo && setAcceso(datos))
      .catch(() => vivo && setAcceso({ proveedor: null }));

    const guardada = vigente(leerGuardado<SesionDeLaCuenta | null>('localStorage', clave, null));
    setSesion(guardada);
    if (guardada)
      consultarSesionDeCliente(subdominio, guardada.token)
        .then(({ cliente, venceEn }) => {
          if (!vivo) return;
          const actual = { ...guardada, cliente, venceEn };
          guardar('localStorage', clave, actual);
          setSesion(actual);
        })
        .catch((error: unknown) => {
          if (!vivo || !(error instanceof ErrorDeLaApi) || error.estado !== 401) return;
          guardar('localStorage', clave, null);
          setSesion(null);
        });
    return () => {
      vivo = false;
    };
  }, [clave, subdominio]);

  useEffect(() => {
    if (!hojaAbierta && boton.current) {
      boton.current.focus({ preventScroll: true });
      boton.current = null;
    }
  }, [hojaAbierta]);

  const olvidar = useCallback(() => {
    guardar('localStorage', clave, null);
    setSesion(null);
  }, [clave]);

  async function ingresar(credencial: string) {
    setIngresando(true);
    setAviso('');
    try {
      const { token, cliente, venceEn } = await ingresarCliente(subdominio, credencial);
      const nueva = { token, cliente, venceEn };
      guardar('localStorage', clave, nueva);
      setSesion(nueva);
    } catch (error) {
      setAviso(
        error instanceof ErrorDeLaApi && error.estado === 401
          ? 'No pudimos comprobar tu cuenta. Intenta de nuevo.'
          : 'No pudimos entrar ahora. Revisa la conexión y vuelve a intentar.',
      );
    } finally {
      setIngresando(false);
    }
  }

  async function salir() {
    const actual = sesion;
    olvidar();
    if (actual) await cerrarSesionDeCliente(subdominio, actual.token).catch(() => undefined);
  }

  return (
    <Contexto.Provider
      value={{
        subdominio,
        acceso,
        sesion,
        ingresando,
        aviso,
        ingresar,
        salir,
        olvidar,
        hojaAbierta,
        abrirHoja: (origen) => {
          boton.current = origen;
          setHojaAbierta(true);
        },
        cerrarHoja: () => setHojaAbierta(false),
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

export function useCuenta(): Cuenta {
  const cuenta = useContext(Contexto);
  if (!cuenta) throw new Error('Falta el proveedor de la cuenta del cliente.');
  return cuenta;
}

export function useCuentaOpcional(): Cuenta | null {
  return useContext(Contexto);
}
