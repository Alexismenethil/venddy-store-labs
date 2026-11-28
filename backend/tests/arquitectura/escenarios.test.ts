import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { leerEscenarios, revisarTrazabilidad } from './revisor-de-trazabilidad';

const RAIZ_OPENSPEC = path.resolve(__dirname, '..', '..', '..', 'openspec');
const RAIZ_PRUEBAS = path.resolve(__dirname, '..');

describe('Escenarios con prueba', () => {
  test('Escenario sin prueba', () => {
    const raiz = mkdtempSync(path.join(tmpdir(), 'venddy-trazabilidad-'));
    try {
      mkdirSync(path.join(raiz, 'openspec', 'specs', 'demo'), { recursive: true });
      mkdirSync(path.join(raiz, 'pruebas'));
      writeFileSync(
        path.join(raiz, 'openspec', 'specs', 'demo', 'spec.md'),
        '#### Scenario: Caso cubierto\n#### Scenario: Caso huérfano\n',
      );
      writeFileSync(
        path.join(raiz, 'pruebas', 'demo.test.ts'),
        "test('Caso cubierto', () => {});\n",
      );

      const pendientes = revisarTrazabilidad(
        path.join(raiz, 'openspec'),
        path.join(raiz, 'pruebas'),
      );

      expect(pendientes).toEqual([
        { escenario: 'Caso huérfano', especificacion: 'specs/demo/spec.md' },
      ]);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  test('Escenarios del repositorio cubiertos', () => {
    expect(leerEscenarios(RAIZ_OPENSPEC).length).toBeGreaterThanOrEqual(46);
    expect(revisarTrazabilidad(RAIZ_OPENSPEC, RAIZ_PRUEBAS)).toEqual([]);
  });
});
