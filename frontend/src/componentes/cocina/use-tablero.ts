'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  type ComandaDeCocina,
  cambiarComanda,
  consultarTablero,
  entregarPedido,
  marcarComandasVistas,
  type TableroDeCocina,
} from '@/lib/api';
import { type AvisoDelCanalDeCocina, abrirCanalDeCocina } from '@/lib/canal-de-cocina';
import { anticipar, type OperacionDeCocina } from './estado-del-tablero';

const INTERVALO = 25_000;
type EstadoDelCanal = 'en-vivo' | 'reconectando' | 'sin-canal';
interface Lectura {
  tablero: TableroDeCocina;
  recibida: number;
}

export function useTablero() {
  const { estado, ejecutar, restaurar, subdominio } = useSesionDelPersonal();
  const token = estado.fase === 'panel' ? estado.token : null;
  const [anulacion, avisarAnulacion] = useState<AvisoDelCanalDeCocina | null>(null);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [pendientes, setPendientes] = useState<OperacionDeCocina[]>([]);
  const [canal, setCanal] = useState<EstadoDelCanal>('reconectando');
  const [problemaDeLectura, setProblemaDeLectura] = useState('');
  const [problemaDeOperacion, setProblemaDeOperacion] = useState('');
  const [momento, setMomento] = useState(0);
  const orden = useRef(0);
  const cola = useRef(Promise.resolve());
  const montado = useRef(false);
  const vistas = useRef(new Set<string>());

  const leer = useCallback(async () => {
    if (!token) return;
    const revision = ++orden.current;
    try {
      const tablero = await ejecutar((sesion) => consultarTablero(subdominio, sesion));
      if (orden.current !== revision) return;
      const recibida = performance.now();
      setMomento(recibida);
      setLectura({ tablero, recibida });
      setProblemaDeLectura('');
    } catch (error) {
      if (orden.current === revision) setProblemaDeLectura(mensajeDelPersonal(error));
    }
  }, [ejecutar, subdominio, token]);

  useEffect(() => {
    if (!token) return;
    montado.current = true;
    void leer();
    let demora: ReturnType<typeof setTimeout> | undefined;
    let anuncio: ReturnType<typeof setTimeout> | undefined;
    let retirarAviso: ReturnType<typeof setTimeout> | undefined;
    const reconectando = () => {
      setCanal('reconectando');
      clearTimeout(demora);
      demora = setTimeout(() => setCanal('sin-canal'), 1_500);
    };
    reconectando();
    const desconectar = abrirCanalDeCocina(subdominio, token, {
      conectado: () => {
        clearTimeout(demora);
        clearTimeout(anuncio);
        anuncio = undefined;
        setCanal('en-vivo');
        void leer();
      },
      desconectado: reconectando,
      aviso: (cambio) => {
        if (cambio?.estado === 'anulada') {
          avisarAnulacion(cambio);
          clearTimeout(retirarAviso);
          retirarAviso = setTimeout(() => avisarAnulacion(null), 12_000);
        }
        if (anuncio !== undefined) return;
        anuncio = setTimeout(() => {
          anuncio = undefined;
          if (document.visibilityState === 'visible') void leer();
        }, 150);
      },
      revisarSesion: () => {
        void restaurar();
      },
    });
    const visible = () => {
      if (document.visibilityState === 'visible') void leer();
    };
    const respaldo = setInterval(visible, INTERVALO);
    const reloj = setInterval(() => setMomento(performance.now()), 1_000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', visible);
    return () => {
      montado.current = false;
      orden.current++;
      desconectar();
      clearTimeout(demora);
      clearTimeout(anuncio);
      clearTimeout(retirarAviso);
      clearInterval(respaldo);
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', visible);
    };
  }, [leer, restaurar, subdominio, token]);

  const registrarVistas = useCallback(
    async (comandas: ComandaDeCocina[]) => {
      const nuevas = comandas.filter(({ id, vistaEn }) => !vistaEn && !vistas.current.has(id));
      for (let i = 0; i < nuevas.length; i += 100) {
        const ids = nuevas.slice(i, i + 100).map(({ id }) => id);
        for (const id of ids) vistas.current.add(id);
        try {
          await ejecutar((sesion) => marcarComandasVistas(subdominio, sesion, ids));
        } catch {
          for (const id of ids) vistas.current.delete(id);
        }
      }
    },
    [ejecutar, subdominio],
  );

  function anotar(operacion: OperacionDeCocina) {
    orden.current++;
    setProblemaDeOperacion('');
    setPendientes((anteriores) => [...anteriores, operacion]);
    cola.current = cola.current.then(async () => {
      if (!montado.current) return;
      try {
        const cambio =
          operacion.tipo === 'comanda'
            ? await ejecutar((sesion) =>
                cambiarComanda(subdominio, sesion, operacion.id, operacion.estado),
              )
            : null;
        if (operacion.tipo === 'entrega')
          await ejecutar((sesion) => entregarPedido(subdominio, sesion, operacion.id));
        if (!montado.current) return;
        orden.current++;
        setLectura((actual) => {
          if (!actual) return actual;
          const tablero = anticipar(actual.tablero, operacion);
          return {
            ...actual,
            tablero: {
              ...tablero,
              comandas: tablero.comandas.map((comanda) => {
                if (!cambio || comanda.id !== operacion.id) return comanda;
                return { ...comanda, estadoPedido: cambio.estadoPedido, listaEn: cambio.listaEn };
              }),
            },
          };
        });
      } catch (error) {
        if (montado.current) setProblemaDeOperacion(mensajeDelPersonal(error));
      } finally {
        if (montado.current) {
          setPendientes((anteriores) => anteriores.filter((otra) => otra !== operacion));
          void leer();
        }
      }
    });
  }

  const tablero = lectura ? pendientes.reduce(anticipar, lectura.tablero) : null;
  const ahora = lectura
    ? Date.parse(lectura.tablero.ahora) + Math.max(0, momento - lectura.recibida)
    : 0;
  return {
    tablero,
    anulacion,
    ahora,
    canal,
    problemaDeLectura,
    problemaDeOperacion,
    leer,
    anotar,
    registrarVistas,
  };
}
