import { createWriteStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { io, type Socket } from 'socket.io-client';
import type { AccesosDelNegocio } from './preparar-ensayo';
import { ARCHIVO_DE_ACCESOS } from './preparar-ensayo';

export interface LlegadaACocina {
  subdominio: string;
  comandaId: string;
  pedidoId: string;
  llegadaMs: number;
  demoraMs: number;
}

export interface CocinaMedida {
  subdominio: string;
  token: string;
}

export function instanteDeUuidV7(id: string): number {
  return Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16);
}

export class MedidorDeLlegada {
  readonly llegadas: LlegadaACocina[] = [];
  private readonly sockets: Socket[] = [];

  constructor(
    private readonly api: string,
    private readonly alLlegar: (llegada: LlegadaACocina) => void = () => {},
  ) {}

  async conectar(cocinas: readonly CocinaMedida[]): Promise<void> {
    await Promise.all(
      cocinas.map(
        ({ subdominio, token }) =>
          new Promise<void>((resolver, rechazar) => {
            const socket = io(this.api, {
              auth: { subdominio, token },
              transports: ['websocket'],
              reconnection: true,
            });
            this.sockets.push(socket);
            socket.on('comanda:nueva', ({ comandaId, pedidoId }) => {
              const llegadaMs = Date.now();
              const llegada = {
                subdominio,
                comandaId,
                pedidoId,
                llegadaMs,
                demoraMs: llegadaMs - instanteDeUuidV7(comandaId),
              };
              this.llegadas.push(llegada);
              this.alLlegar(llegada);
            });
            socket.once('connect', () => resolver());
            socket.once('connect_error', rechazar);
          }),
      ),
    );
  }

  cerrar(): void {
    for (const socket of this.sockets.splice(0)) socket.disconnect();
  }
}

async function principal() {
  const api = process.env.API_URL ?? 'http://localhost:4000';
  const salida = process.argv[2];
  if (!salida) throw new Error('Indica el archivo donde se guardan las llegadas.');
  const { negocios } = JSON.parse(await readFile(ARCHIVO_DE_ACCESOS, 'utf8')) as {
    negocios: AccesosDelNegocio[];
  };
  const archivo = createWriteStream(salida, { flags: 'a' });
  const medidor = new MedidorDeLlegada(api, (llegada) =>
    archivo.write(`${JSON.stringify(llegada)}\n`),
  );
  await medidor.conectar(
    negocios.map(({ subdominio, personal }) => {
      const cocina = personal.find(({ rol }) => rol === 'preparacion');
      if (!cocina) throw new Error(`Falta la cocina de ${subdominio}.`);
      return { subdominio, token: cocina.token };
    }),
  );
  console.info(`Medidor conectado a ${negocios.length} cocinas.`);
  const terminar = () => {
    medidor.cerrar();
    archivo.end(() => {
      console.info(`Llegadas registradas: ${medidor.llegadas.length}.`);
      process.exit(0);
    });
  };
  process.once('SIGTERM', terminar);
  process.once('SIGINT', terminar);
}

if (require.main === module) {
  principal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
