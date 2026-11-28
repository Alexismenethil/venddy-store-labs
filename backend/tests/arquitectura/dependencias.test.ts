import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { revisarArquitectura, type Violacion } from './revisor-de-arquitectura';

const RAIZ_SRC = path.resolve(__dirname, '..', '..', 'src');
const proyectos: string[] = [];

function revisarProyecto(archivos: Record<string, string>): Violacion[] {
  const raiz = mkdtempSync(path.join(tmpdir(), 'venddy-arquitectura-'));
  proyectos.push(raiz);
  for (const [ruta, contenido] of Object.entries(archivos)) {
    mkdirSync(path.dirname(path.join(raiz, ruta)), { recursive: true });
    writeFileSync(path.join(raiz, ruta), contenido);
  }
  return revisarArquitectura(raiz);
}

const PRODUCTO = 'export class Producto {}\n';
const CATALOGO = {
  'modulos/catalogo/dominio/producto.ts': PRODUCTO,
  'modulos/catalogo/index.ts': "export { Producto } from './dominio/producto';\n",
};

afterAll(() => {
  for (const raiz of proyectos) rmSync(raiz, { recursive: true, force: true });
});

describe('Núcleo independiente', () => {
  test('Dominio importa un paquete externo', () => {
    const violaciones = revisarProyecto({
      'modulos/pedidos/dominio/pedido.ts':
        "import express from 'express';\nexport const x = express;\n",
    });

    expect(violaciones).toContainEqual({
      archivo: 'modulos/pedidos/dominio/pedido.ts',
      importacion: 'express',
      regla: 'El núcleo no importa paquetes externos',
    });
  });

  test('Aplicación importa infraestructura', () => {
    const violaciones = revisarProyecto({
      'modulos/pedidos/infraestructura/repositorio-postgres.ts': 'export class Repositorio {}\n',
      'modulos/pedidos/aplicacion/registrar-pedido.caso-uso.ts':
        "import { Repositorio } from '../infraestructura/repositorio-postgres';\nexport const r = Repositorio;\n",
    });

    expect(violaciones).toContainEqual({
      archivo: 'modulos/pedidos/aplicacion/registrar-pedido.caso-uso.ts',
      importacion: '../infraestructura/repositorio-postgres',
      regla: 'aplicacion no puede importar infraestructura',
    });
  });

  test('detecta importaciones de tipos, dinámicas y de la plataforma de ejecución', () => {
    const violaciones = revisarProyecto({
      'compartido/dominio/reloj.ts':
        "import type { Request } from 'express';\nimport { randomUUID } from 'node:crypto';\nexport const cargar = () => import('pino');\nexport type R = Request;\nexport type Base = import('pg').Pool;\nexport const id = randomUUID;\n",
    });

    expect(violaciones.map((violacion) => violacion.importacion)).toEqual([
      'express',
      'node:crypto',
      'pino',
      'pg',
    ]);
  });
});

describe('Presentación sin acceso a datos', () => {
  test('Presentación importa el cliente de base de datos', () => {
    const violaciones = revisarProyecto({
      'modulos/pedidos/presentacion/pedidos.rutas.ts':
        "import { Pool } from 'pg';\nexport const p = Pool;\n",
    });

    expect(violaciones).toContainEqual({
      archivo: 'modulos/pedidos/presentacion/pedidos.rutas.ts',
      importacion: 'pg',
      regla: 'Presentación no accede a la base de datos',
    });
  });

  test('presentación tampoco importa infraestructura', () => {
    const violaciones = revisarProyecto({
      'compartido/infraestructura/postgres.ts': 'export const pool = {};\n',
      'compartido/presentacion/rutas.ts':
        "import { pool } from '../infraestructura/postgres';\nexport const p = pool;\n",
    });

    expect(violaciones.map((violacion) => violacion.regla)).toEqual([
      'presentacion no puede importar infraestructura',
    ]);
  });
});

describe('Módulos por su API pública', () => {
  test('Importación interna de otro módulo', () => {
    const violaciones = revisarProyecto({
      ...CATALOGO,
      'modulos/pedidos/aplicacion/registrar-pedido.caso-uso.ts':
        "import { Producto } from '../../catalogo/dominio/producto';\nexport const p = Producto;\n",
    });

    expect(violaciones).toContainEqual({
      archivo: 'modulos/pedidos/aplicacion/registrar-pedido.caso-uso.ts',
      importacion: '../../catalogo/dominio/producto',
      regla: 'Un módulo usa a otro solo por su índice',
    });
  });

  test('Importación por la API pública', () => {
    const violaciones = revisarProyecto({
      ...CATALOGO,
      'modulos/pedidos/aplicacion/registrar-pedido.caso-uso.ts':
        "import { Producto } from '../../catalogo';\nexport const p = Producto;\n",
    });

    expect(violaciones).toEqual([]);
  });

  test('Compartido depende de un módulo', () => {
    const violaciones = revisarProyecto({
      ...CATALOGO,
      'compartido/aplicacion/consulta.ts':
        "import { Producto } from '../../modulos/catalogo';\nexport const p = Producto;\n",
    });

    expect(violaciones).toContainEqual({
      archivo: 'compartido/aplicacion/consulta.ts',
      importacion: '../../modulos/catalogo',
      regla: 'Compartido no depende de los módulos',
    });
  });

  test('el índice expone solo dominio y aplicación, y los archivos sueltos se rechazan', () => {
    const violaciones = revisarProyecto({
      'modulos/catalogo/infraestructura/repositorio.ts': 'export class Repositorio {}\n',
      'modulos/catalogo/index.ts': "export { Repositorio } from './infraestructura/repositorio';\n",
      'modulos/catalogo/utilidades.ts': 'export const x = 1;\n',
    });

    expect(violaciones.map((violacion) => violacion.regla)).toEqual([
      'El índice solo expone dominio y aplicación',
      'El archivo está fuera de un módulo o de una capa',
    ]);
  });
});

describe('Archivos pequeños', () => {
  test('Archivo extenso', () => {
    const violaciones = revisarProyecto({
      'compartido/dominio/largo.ts': 'export const linea = 1;\n'.repeat(301),
    });

    expect(violaciones).toEqual([
      { archivo: 'compartido/dominio/largo.ts', regla: 'Archivo de 301 líneas; el máximo es 300' },
    ]);
  });
});

describe('Código del repositorio conforme', () => {
  test('Revisión del código actual', () => {
    expect(revisarArquitectura(RAIZ_SRC)).toEqual([]);
  });
});
