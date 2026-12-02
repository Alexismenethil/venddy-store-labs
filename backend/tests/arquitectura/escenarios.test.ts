import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { leerEscenarios, revisarTrazabilidad } from './revisor-de-trazabilidad';

const RAIZ_OPENSPEC = path.resolve(__dirname, '..', '..', '..', 'openspec');
const RAICES_DE_PRUEBAS = [
  path.resolve(__dirname, '..'),
  path.resolve(__dirname, '..', '..', '..', 'frontend', 'tests'),
  path.resolve(__dirname, '..', '..', '..', 'frontend', 'e2e'),
];

describe('Escenarios con prueba', () => {
  test('Escenario sin prueba', () => {
    const raiz = mkdtempSync(path.join(tmpdir(), 'venddy-trazabilidad-'));
    try {
      mkdirSync(path.join(raiz, 'openspec', 'specs', 'demo'), { recursive: true });
      mkdirSync(path.join(raiz, 'pruebas'));
      mkdirSync(path.join(raiz, 'web'));
      writeFileSync(
        path.join(raiz, 'openspec', 'specs', 'demo', 'spec.md'),
        '#### Scenario: Caso cubierto\n#### Scenario: Caso en la web\n#### Scenario: Recorrido móvil\n#### Scenario: Caso huérfano\n',
      );
      writeFileSync(
        path.join(raiz, 'pruebas', 'demo.test.ts'),
        "test('Caso cubierto', () => {});\n",
      );
      writeFileSync(path.join(raiz, 'web', 'demo.test.tsx'), "test('Caso en la web', () => {});\n");

      writeFileSync(
        path.join(raiz, 'web', 'carta.spec.ts'),
        "test('Recorrido móvil', () => {});\n",
      );

      const pendientes = revisarTrazabilidad(path.join(raiz, 'openspec'), [
        path.join(raiz, 'pruebas'),
        path.join(raiz, 'web'),
      ]);

      expect(pendientes).toEqual([
        { escenario: 'Caso huérfano', especificacion: 'specs/demo/spec.md' },
      ]);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  test('Escenario cubierto por la colección de la API', () => {
    const raiz = mkdtempSync(path.join(tmpdir(), 'venddy-trazabilidad-'));
    try {
      mkdirSync(path.join(raiz, 'openspec', 'specs', 'demo'), { recursive: true });
      mkdirSync(path.join(raiz, 'api'));
      writeFileSync(
        path.join(raiz, 'openspec', 'specs', 'demo', 'spec.md'),
        '#### Scenario: Recorrido por la API\n#### Scenario: Solicitud suelta\n',
      );
      writeFileSync(
        path.join(raiz, 'api', 'demo.postman_collection.json'),
        JSON.stringify({
          item: [{ name: 'Recorrido por la API', item: [{ name: 'Solicitud suelta' }] }],
        }),
      );

      expect(revisarTrazabilidad(path.join(raiz, 'openspec'), [path.join(raiz, 'api')])).toEqual([
        { escenario: 'Solicitud suelta', especificacion: 'specs/demo/spec.md' },
      ]);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  test('Escenarios del repositorio cubiertos', () => {
    const escenariosUnicos = new Set(
      leerEscenarios(RAIZ_OPENSPEC).map(({ escenario }) => escenario),
    );
    expect(escenariosUnicos.size).toBeGreaterThanOrEqual(428);
    expect(revisarTrazabilidad(RAIZ_OPENSPEC, RAICES_DE_PRUEBAS)).toEqual([]);
  });
});
