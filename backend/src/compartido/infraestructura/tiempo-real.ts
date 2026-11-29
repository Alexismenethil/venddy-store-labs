import type { Server as ServidorHttp } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { ErrorDeDominio } from '../dominio/errores';
import { esOrigenPermitido } from '../dominio/origen-web';

type Autorizar = (subdominio: string, token: string) => Promise<string[]>;
interface Credenciales {
  subdominio: string;
  token: string;
}

function credencialesDe(auth: Record<string, unknown>): Credenciales | null {
  const { subdominio, token } = auth;
  return typeof subdominio === 'string' &&
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdominio) &&
    typeof token === 'string' &&
    /^[A-Za-z0-9_-]{43}$/.test(token)
    ? { subdominio, token }
    : null;
}

function codigo(error: unknown) {
  return error instanceof ErrorDeDominio ? error.codigo : 'canal-no-disponible';
}

const salaDeEstacion = (id: string) => `estacion:${id}`;

export class CanalDeTiempoReal {
  private io?: Server;
  private intervalo?: NodeJS.Timeout;
  private autorizar?: Autorizar;
  private readonly credenciales = new WeakMap<Socket, Credenciales>();

  constructor(
    private readonly origenWeb: string,
    private readonly intervaloMs = 30_000,
  ) {}

  configurarAutorizacion(autorizar: Autorizar) {
    this.autorizar = autorizar;
  }

  adjuntar(servidor: ServidorHttp) {
    const autorizar = this.autorizar;
    if (!autorizar || this.io)
      throw new Error('El canal requiere autorización y un solo servidor HTTP.');
    const origenPermitido = (origen: string | undefined) =>
      origen === undefined || esOrigenPermitido(origen, this.origenWeb);
    const io = new Server(servidor, {
      serveClient: false,
      maxHttpBufferSize: 1024,
      cors: { origin: (origen, aceptar) => aceptar(null, origenPermitido(origen)) },
      allowRequest: (req, aceptar) => aceptar(null, origenPermitido(req.headers.origin)),
    });
    this.io = io;

    io.use(async (socket, siguiente) => {
      const datos = credencialesDe(socket.handshake.auth);
      if (!datos) return siguiente(new Error('sesion-no-valida'));
      try {
        socket.data.estaciones = await autorizar(datos.subdominio, datos.token);
        this.credenciales.set(socket, datos);
        siguiente();
      } catch (error) {
        siguiente(new Error(codigo(error)));
      }
    });
    io.on('connection', (socket) => {
      void socket.join((socket.data.estaciones as string[]).map(salaDeEstacion));
    });

    let revisando = false;
    this.intervalo = setInterval(async () => {
      if (revisando) return;
      revisando = true;
      try {
        for (const socket of io.sockets.sockets.values()) {
          const datos = this.credenciales.get(socket);
          if (!datos) continue;
          try {
            const nuevas = new Set(
              (await autorizar(datos.subdominio, datos.token)).map(salaDeEstacion),
            );
            if (!socket.connected) continue;
            const anteriores = [...socket.rooms].filter((sala) => sala.startsWith('estacion:'));
            for (const sala of anteriores.filter((sala) => !nuevas.has(sala)))
              await socket.leave(sala);
            const faltantes = [...nuevas].filter((sala) => !socket.rooms.has(sala));
            await socket.join(faltantes);
            if (faltantes.length > 0 || anteriores.length !== nuevas.size)
              socket.emit('estaciones:actualizadas');
          } catch (error) {
            socket.emit('sesion:cerrada', codigo(error));
            socket.disconnect(true);
          }
        }
      } finally {
        revisando = false;
      }
    }, this.intervaloMs);
    this.intervalo.unref();
  }

  emitir(estacionId: string, evento: string, payload: object) {
    this.io?.to(salaDeEstacion(estacionId)).emit(evento, payload);
  }

  cerrar(alTerminar: (error?: Error) => void) {
    clearInterval(this.intervalo);
    const io = this.io;
    this.io = undefined;
    if (!io) return alTerminar();
    void io.close(alTerminar);
  }
}
