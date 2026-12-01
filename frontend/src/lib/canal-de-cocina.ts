import { io } from 'socket.io-client';
import { API_PUBLICA } from './cliente-http';

export interface AvisoDelCanalDeCocina {
  comandaId: string;
  numero: number;
  estado: 'pendiente' | 'lista' | 'anulada';
}

interface AccionesDelCanal {
  conectado: () => void;
  desconectado: () => void;
  aviso: (cambio?: AvisoDelCanalDeCocina) => void;
  revisarSesion: () => void;
}

export function abrirCanalDeCocina(subdominio: string, token: string, acciones: AccionesDelCanal) {
  const socket = io(API_PUBLICA, { auth: { subdominio, token }, autoConnect: false });
  let reintentar: ReturnType<typeof setTimeout> | undefined;

  function comprobar(codigo: string) {
    if (codigo === 'sesion-no-valida' || codigo === 'permiso-denegado') {
      acciones.revisarSesion();
      return;
    }
    clearTimeout(reintentar);
    reintentar = setTimeout(() => socket.connect(), 5_000);
  }

  socket.on('connect', acciones.conectado);
  socket.on('disconnect', acciones.desconectado);
  socket.on('connect_error', (error) => {
    acciones.desconectado();
    if (!socket.active) comprobar(error.message);
  });
  socket.on('sesion:cerrada', comprobar);
  socket.on('estaciones:actualizadas', acciones.aviso);
  socket.on('comanda:nueva', acciones.aviso);
  socket.on('comanda:actualizada', acciones.aviso);
  socket.connect();

  return () => {
    clearTimeout(reintentar);
    socket.removeAllListeners();
    socket.disconnect();
  };
}
