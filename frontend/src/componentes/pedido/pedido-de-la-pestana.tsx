'use client';

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { useCuentaOpcional } from '@/componentes/cuenta/cuenta-del-cliente';
import {
  type ConfirmacionDePedido,
  type Consumo,
  ErrorDeLaApi,
  type LineaRechazada,
  registrarPedido,
} from '@/lib/api';
import { guardar, leerGuardado } from './almacenamiento';
import { type EstadoDeMesa, useMesaDelQr } from './mesa-del-qr';
import { type PedidoSeguido, useMisPedidos } from './mis-pedidos';
import type { LineaDeLaPestana } from './tipos-de-pedido';

type Accion =
  | { tipo: 'cargar'; lineas: LineaDeLaPestana[] }
  | { tipo: 'agregar'; linea: LineaDeLaPestana }
  | { tipo: 'cantidad'; id: string; cantidad: number }
  | { tipo: 'quitar'; id: string }
  | { tipo: 'vaciar' };

type Intento = { huella: string; clave: string };

type Envio =
  | { estado: 'listo' | 'enviando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'rechazado'; lineas: LineaRechazada[] }
  | { estado: 'confirmado'; pedido: ConfirmacionDePedido };

export interface QuienPide {
  nombre: string;
  consumo: Consumo;
}

interface PedidoDePestana {
  lineas: LineaDeLaPestana[];
  pedidos: PedidoSeguido[];
  cantidad: number;
  total: number;
  mesa: EstadoDeMesa;
  aviso: string;
  envio: Envio;
  agregar: (linea: LineaDeLaPestana) => boolean;
  cambiarCantidad: (id: string, cantidad: number) => void;
  quitar: (id: string) => void;
  enviar: (quien: QuienPide) => Promise<void>;
  nombreRecordado: string;
  hojaAbierta: boolean;
  abrirHoja: (boton: HTMLButtonElement) => void;
  cerrarHoja: () => void;
}

const Contexto = createContext<PedidoDePestana | null>(null);
const LIMITE_DE_LINEAS = 30;

function reducir(lineas: LineaDeLaPestana[], accion: Accion): LineaDeLaPestana[] {
  switch (accion.tipo) {
    case 'cargar':
      return accion.lineas;
    case 'agregar':
      return [...lineas, accion.linea];
    case 'cantidad':
      return lineas.map((linea) =>
        linea.id === accion.id
          ? { ...linea, solicitud: { ...linea.solicitud, cantidad: accion.cantidad } }
          : linea,
      );
    case 'quitar':
      return lineas.filter(({ id }) => id !== accion.id);
    case 'vaciar':
      return [];
  }
}

export function PedidoDeLaPestana({
  subdominio,
  children,
}: {
  subdominio: string;
  children: ReactNode;
}) {
  const clave = `venddy:pedido:${subdominio}`;
  const claveDelNombre = `venddy:nombre:${subdominio}`;
  const cuenta = useCuentaOpcional();
  const [nombreRecordado, setNombreRecordado] = useState('');
  const [lineas, cambiar] = useReducer(reducir, []);
  const [cargado, setCargado] = useState(false);
  const [aviso, setAviso] = useState('');
  const [envio, setEnvio] = useState<Envio>({ estado: 'listo' });
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const intento = useRef<Intento | null>(null);
  const enviando = useRef(false);
  const botonDeHoja = useRef<HTMLButtonElement | null>(null);
  const { mesa, invalidar } = useMesaDelQr(subdominio);
  const { pedidos, seguir } = useMisPedidos(subdominio);

  useEffect(() => {
    const anterior = leerGuardado<{ lineas: LineaDeLaPestana[]; intento: Intento | null }>(
      'sessionStorage',
      clave,
      { lineas: [], intento: null },
    );
    intento.current = anterior.intento;
    cambiar({ tipo: 'cargar', lineas: anterior.lineas });
    setNombreRecordado(leerGuardado('localStorage', claveDelNombre, ''));
    setCargado(true);
  }, [clave, claveDelNombre]);

  useEffect(() => {
    if (cargado) guardar('sessionStorage', clave, { lineas, intento: intento.current });
  }, [cargado, clave, lineas]);

  useEffect(() => {
    if (!hojaAbierta && botonDeHoja.current) {
      botonDeHoja.current.focus({ preventScroll: true });
      botonDeHoja.current = null;
    }
  }, [hojaAbierta]);

  function editar(accion: Accion) {
    if (enviando.current) return;
    intento.current = null;
    setEnvio({ estado: 'listo' });
    cambiar(accion);
  }

  function agregar(linea: LineaDeLaPestana): boolean {
    if (lineas.length >= LIMITE_DE_LINEAS) {
      setAviso('Tu pedido admite hasta 30 líneas. Revísalo para liberar espacio.');
      return false;
    }
    editar({ tipo: 'agregar', linea });
    setAviso(`${linea.producto} agregado al pedido`);
    return true;
  }

  async function enviar({ nombre, consumo }: QuienPide) {
    if (enviando.current || mesa.estado !== 'valida' || lineas.length === 0) return;
    enviando.current = true;
    setEnvio({ estado: 'enviando' });

    try {
      const sesion = cuenta?.sesion?.token;
      const cuerpo = {
        cliente: { nombre: nombre.trim().replace(/\s+/g, ' ') },
        consumo,
        lineas: lineas.map(({ solicitud }) => solicitud),
      };
      const huella = JSON.stringify({ mesa: mesa.nombre, cuenta: sesion ?? null, ...cuerpo });
      if (intento.current?.huella !== huella)
        intento.current = { huella, clave: crypto.randomUUID() };
      guardar('sessionStorage', clave, { lineas, intento: intento.current });

      const pedido = await registrarPedido(
        subdominio,
        mesa.token,
        intento.current.clave,
        cuerpo,
        sesion,
      );
      seguir(pedido);
      if (!sesion) {
        guardar('localStorage', claveDelNombre, cuerpo.cliente.nombre);
        setNombreRecordado(cuerpo.cliente.nombre);
      }
      intento.current = null;
      cambiar({ tipo: 'vaciar' });
      guardar('sessionStorage', clave, null);
      setEnvio({ estado: 'confirmado', pedido });
    } catch (error) {
      if (error instanceof ErrorDeLaApi && error.estado === 422 && error.problema?.lineas) {
        setEnvio({ estado: 'rechazado', lineas: error.problema.lineas });
      } else if (error instanceof ErrorDeLaApi && error.estado === 401) {
        invalidar();
        setEnvio({ estado: 'listo' });
      } else {
        setEnvio({ estado: 'error', mensaje: mensajeDeEnvio(error) });
      }
    } finally {
      enviando.current = false;
    }
  }

  return (
    <Contexto.Provider
      value={{
        lineas,
        pedidos,
        mesa,
        aviso,
        envio,
        agregar,
        enviar,
        nombreRecordado,
        hojaAbierta,
        cantidad: lineas.reduce((total, { solicitud }) => total + solicitud.cantidad, 0),
        total: lineas.reduce(
          (total, linea) => total + linea.precioUnitarioCentimos * linea.solicitud.cantidad,
          0,
        ),
        cambiarCantidad: (id, cantidad) => editar({ tipo: 'cantidad', id, cantidad }),
        quitar: (id) => editar({ tipo: 'quitar', id }),
        abrirHoja: (boton) => {
          botonDeHoja.current = boton;
          setHojaAbierta(true);
        },
        cerrarHoja: () => setHojaAbierta(false),
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

function mensajeDeEnvio(error: unknown): string {
  if (error instanceof ErrorDeLaApi) {
    if (error.estado === 429)
      return 'Se alcanzó el límite de pedidos de la mesa. Espera unos instantes.';
    if (error.estado === 409)
      return 'Hay un conflicto con el envío anterior. Revisa tu pedido antes de volver a enviarlo.';
  }
  return 'No pudimos confirmar la recepción. Revisa la conexión y vuelve a intentar.';
}

export function usePedido(): PedidoDePestana {
  const pedido = useContext(Contexto);
  if (!pedido) throw new Error('Falta el proveedor del pedido de la pestaña.');
  return pedido;
}
