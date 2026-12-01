import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

interface Paso {
  run?: string;
  uses?: string;
  if?: string;
  with?: { name?: string; path?: string };
}

interface Trabajo {
  needs?: string[];
  defaults?: { run?: { 'working-directory'?: string } };
  steps: Paso[];
}

interface Flujo {
  on: Record<string, { branches: string[] }>;
  jobs: Record<string, Trabajo>;
}

const TEXTO_DEL_FLUJO = readFileSync(
  path.resolve(__dirname, '..', '..', '..', '.github', 'workflows', 'ci.yml'),
  'utf8',
);
const flujo: Flujo = parse(TEXTO_DEL_FLUJO);
const configuracionJest = require('../../jest.config.js');
const CONFIGURACION_JEST_WEB = readFileSync(
  path.resolve(__dirname, '..', '..', '..', 'frontend', 'jest.config.js'),
  'utf8',
);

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

  test('Frontend verificado', () => {
    const frontend = flujo.jobs.frontend;
    const comandos = (frontend?.steps ?? []).map((paso) => paso.run ?? '').join('\n');

    expect(frontend?.defaults?.run?.['working-directory']).toBe('frontend');
    for (const comando of [
      'npm ci',
      'npm run tipos:api',
      'git diff --exit-code src/lib/tipos-api.ts',
      'npm run typecheck',
      'biome ci',
      'npm run test:cobertura',
      'npm run build',
    ]) {
      expect(comandos).toContain(comando);
    }
  });
  test('Recorridos de la carta verificados', () => {
    const comandos = flujo.jobs.recorridos?.steps.map((paso) => paso.run ?? '').join('\n');
    for (const comando of [
      'docker compose up -d --wait db',
      'npm run esquema:aplicar',
      'npm run semilla',
      'npm run build',
      'dist/servidor.js',
      'next start',
      '/salud/listo',
      'playwright install',
      'npm run recorridos:api',
      'npm run e2e',
      'npm run lighthouse',
    ]) {
      expect(comandos).toContain(comando);
    }
  });
});

describe('Cobertura visible', () => {
  test('Cobertura visible en cada ejecución', () => {
    for (const [trabajo, artefacto] of [
      ['backend', 'cobertura-backend'],
      ['frontend', 'cobertura-frontend'],
    ] as const) {
      const pasos = flujo.jobs[trabajo]?.steps ?? [];
      const resumen = pasos.find((paso) => paso.run?.includes('resumen-de-cobertura.mjs'));
      const publicacion = pasos.find((paso) => paso.with?.name === artefacto);
      expect(resumen?.run).toContain('coverage/coverage-summary.json >> "$GITHUB_STEP_SUMMARY"');
      expect(resumen?.if).toBe('always()');
      expect(publicacion?.uses).toMatch(/^actions\/upload-artifact@/);
      expect(publicacion?.if).toBe('always()');
    }
  });
});

describe('Imagen después de las comprobaciones', () => {
  test('Imagen condicionada', () => {
    expect(flujo.jobs.imagen?.needs).toEqual(
      expect.arrayContaining(['especificaciones', 'backend', 'frontend', 'recorridos']),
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

  test('Umbral de cobertura del frontend', () => {
    expect(CONFIGURACION_JEST_WEB).toContain(
      'coverageThreshold: { global: { lines: 80, statements: 80, branches: 80 } }',
    );
    expect(CONFIGURACION_JEST_WEB).toContain("'!src/lib/tipos-api.ts'");
    expect(CONFIGURACION_JEST_WEB).toContain("'json-summary'");
  });
});
