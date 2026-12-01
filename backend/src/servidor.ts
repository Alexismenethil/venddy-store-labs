import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import type { Pool } from 'pg';
import type { DestinationStream } from 'pino';
import { crearApp } from './app';
import { ConsultarSaludCasoUso } from './compartido/aplicacion/consultar-salud.caso-uso';
import { crearBitacora } from './compartido/infraestructura/bitacora';
import { crearCierreOrdenado } from './compartido/infraestructura/cierre-ordenado';
import { leerConfiguracion } from './compartido/infraestructura/configuracion';
import {
  BaseDeDatosPostgres,
  comprobarCredencial,
  crearPool,
} from './compartido/infraestructura/postgres';
import { crearClientePrisma } from './compartido/infraestructura/prisma';
import { CanalDeTiempoReal } from './compartido/infraestructura/tiempo-real';
import { leerContrato } from './compartido/presentacion/contrato';

const RAIZ = path.resolve(__dirname, '..');

export interface OpcionesDeArranque {
  destinoBitacora?: DestinationStream;
  salir?: (codigo: number) => void;
}

export interface ApiEnEjecucion {
  servidor: Server;
  puerto: number;
  baseDeDatos: Pool;
  detener: (motivo?: string) => Promise<void>;
}

export async function iniciar(
  variables: NodeJS.ProcessEnv,
  opciones: OpcionesDeArranque = {},
): Promise<ApiEnEjecucion> {
  const configuracion = leerConfiguracion(variables);
  const bitacora = crearBitacora({
    nivel: configuracion.nivelBitacora,
    legible: configuracion.entorno === 'development',
    destino: opciones.destinoBitacora,
  });
  const baseDeDatos = crearPool(
    configuracion.urlBaseDeDatos,
    configuracion.conexionesMaximas,
    bitacora,
  );
  const prisma = crearClientePrisma(baseDeDatos);
  const canal = new CanalDeTiempoReal(configuracion.origenWeb);

  let servidor: Server;
  try {
    await comprobarCredencial(baseDeDatos, configuracion.entorno, bitacora);
    const app = crearApp({
      configuracion,
      bitacora,
      prisma,
      canalDeTiempoReal: canal,
      contrato: leerContrato(path.join(RAIZ, 'openapi', 'openapi.yaml')),
      consultarSalud: new ConsultarSaludCasoUso([new BaseDeDatosPostgres(baseDeDatos)]),
      version: JSON.parse(readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version,
      validarRespuestas: configuracion.entorno !== 'production',
    });

    servidor = await new Promise<Server>((resolver, rechazar) => {
      const enEscucha = app.listen(configuracion.puerto);
      enEscucha.once('listening', () => resolver(enEscucha));
      enEscucha.once('error', rechazar);
    });
    canal.adjuntar(servidor);
  } catch (error) {
    await baseDeDatos.end();
    throw error;
  }

  const { port: puerto } = servidor.address() as AddressInfo;

  const cerrar = crearCierreOrdenado({
    servidor: { close: (alTerminar) => canal.cerrar(alTerminar) },
    pool: {
      end: async () => {
        await prisma.$disconnect();
        await baseDeDatos.end();
      },
    },
    bitacora,
    plazoMs: configuracion.plazoCierreMs,
    salir: opciones.salir ?? ((codigo) => process.exit(codigo)),
  });
  const alRecibirSenal = (senal: NodeJS.Signals) => {
    void detener(senal);
  };
  async function detener(motivo = 'detener') {
    process.off('SIGTERM', alRecibirSenal);
    process.off('SIGINT', alRecibirSenal);
    await cerrar(motivo);
  }
  process.on('SIGTERM', alRecibirSenal);
  process.on('SIGINT', alRecibirSenal);

  bitacora.info({ puerto, entorno: configuracion.entorno }, 'Venddy API en ejecución');
  return { servidor, puerto, baseDeDatos, detener };
}

if (require.main === module) {
  iniciar(process.env).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
