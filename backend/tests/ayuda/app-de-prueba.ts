import path from 'node:path';
import { Writable } from 'node:stream';
import { Pool } from 'pg';
import { crearApp, type DependenciasDeApp } from '../../src/app';
import type { InformeDeSalud } from '../../src/compartido/aplicacion/consultar-salud.caso-uso';
import { crearBitacora } from '../../src/compartido/infraestructura/bitacora';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { leerContrato } from '../../src/compartido/presentacion/contrato';
import { URL_INACCESIBLE } from './entorno-de-pruebas';

export const RUTA_DEL_CONTRATO = path.resolve(__dirname, '..', '..', 'openapi', 'openapi.yaml');
export const VERSION_PUBLICADA: string = require('../../package.json').version;

export function capturarBitacora(nivel = 'info') {
  const lineas: string[] = [];
  const destino = new Writable({
    write(trozo, _codificacion, listo) {
      lineas.push(String(trozo));
      listo();
    },
  });
  return { bitacora: crearBitacora({ nivel, legible: false, destino }), destino, lineas };
}

export const bitacoraSilenciosa = () => crearBitacora({ nivel: 'silent', legible: false });

export const saludFija = (informe: InformeDeSalud) => ({ ejecutar: async () => informe });

export function crearAppDePrueba(cambios: Partial<DependenciasDeApp> = {}) {
  return crearApp({
    configuracion: {
      origenWeb: 'http://localhost:3000',
      limitePorMinuto: 1_000,
      proxiesConfiables: 0,
      cartaTtlMs: 20_000,
      secretoDeSeguimiento: 'secreto-ficticio-para-pruebas-solamente',
      pedidosPorMinutoPorMesa: 10,
      cuentasLocales: true,
      operadoresDePlataforma: ['lucia@venddy.test'],
    },
    bitacora: bitacoraSilenciosa(),
    prisma: crearClientePrisma(new Pool({ connectionString: URL_INACCESIBLE })),
    contrato: leerContrato(RUTA_DEL_CONTRATO),
    consultarSalud: saludFija({ listo: true, dependencias: { baseDeDatos: 'disponible' } }),
    version: VERSION_PUBLICADA,
    validarRespuestas: true,
    ...cambios,
  });
}
