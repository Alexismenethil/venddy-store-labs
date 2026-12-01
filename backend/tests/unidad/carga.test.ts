import { readFileSync } from 'node:fs';
import path from 'node:path';

const GUION = readFileSync(path.resolve(__dirname, '..', 'carga', 'carta.k6.js'), 'utf8');

describe('Carta bajo carga', () => {
  test('Umbrales de la prueba de carga', () => {
    expect(GUION).toMatch(/executor: 'constant-arrival-rate'/);
    expect(GUION).toMatch(/rate: 32,/);
    expect(GUION).toMatch(/timeUnit: '1s'/);
    expect(GUION).toMatch(/duration: '2m'/);
    expect(GUION).toContain("http_req_duration: ['p(95)<=500']");
    expect(GUION).toContain("http_req_failed: ['rate<0.01']");
    expect(GUION).toContain("dropped_iterations: ['count==0']");
    expect(GUION).toContain('http.expectedStatuses(200)');
  });
});
