import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

interface Paso {
  run?: string;
}

interface Flujo {
  on: Record<string, { branches: string[] }>;
  jobs: Record<string, { needs?: string[]; steps: Paso[] }>;
}

const TEXTO_DEL_FLUJO = readFileSync(
  path.resolve(__dirname, '..', '..', '..', '.github', 'workflows', 'ci.yml'),
  'utf8',
);
const flujo: Flujo = parse(TEXTO_DEL_FLUJO);
const configuracionJest = require('../../jest.config.js');

describe('Comprobaciones en cada cambio', () => {
  test('Disparadores del flujo', () => {
    expect(flujo.on.push?.branches).toContain('main');
    expect(flujo.on.pull_request?.branches).toContain('main');
  });

  test('Fallas visibles', () => {
    expect(TEXTO_DEL_FLUJO).not.toMatch(/continue-on-error/);
    expect(TEXTO_DEL_FLUJO).not.toMatch(/\|\|\s*true/);
  });

  test('ejecuta especificaciones, tipos, lint y pruebas con cobertura', () => {
    const comandos = Object.values(flujo.jobs)
      .flatMap((trabajo) => trabajo.steps)
      .map((paso) => paso.run ?? '')
      .join('\n');

    for (const comando of ['validate --all --strict', 'typecheck', 'biome ci', 'test:cobertura']) {
      expect(comandos).toContain(comando);
    }
  });
});

describe('Imagen después de las comprobaciones', () => {
  test('Imagen condicionada', () => {
    expect(flujo.jobs.imagen?.needs).toEqual(
      expect.arrayContaining(['especificaciones', 'backend']),
    );
  });
});

describe('Cobertura mínima', () => {
  test('Umbral de cobertura', () => {
    const { global } = configuracionJest.coverageThreshold;

    for (const medida of ['branches', 'functions', 'lines', 'statements']) {
      expect(global[medida]).toBeGreaterThanOrEqual(80);
    }
    expect(configuracionJest.collectCoverageFrom).toContain('!src/generated/**');
  });
});
