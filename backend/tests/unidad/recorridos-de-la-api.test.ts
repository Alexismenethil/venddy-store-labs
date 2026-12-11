import { readFileSync } from 'node:fs';
import path from 'node:path';

interface Solicitud {
  name: string;
  request?: {
    url: string;
    header?: { key: string; value: string }[];
    body?: { raw: string };
  };
  item?: Solicitud[];
}

const RAIZ = path.resolve(__dirname, '..', 'api');
const { item: carpetas } = JSON.parse(
  readFileSync(path.join(RAIZ, 'venddy.postman_collection.json'), 'utf8'),
) as { item: Solicitud[] };
const solicitudes = carpetas.flatMap(({ item = [] }) => item);
const { values } = JSON.parse(
  readFileSync(path.join(RAIZ, 'local.postman_environment.json'), 'utf8'),
) as { values: { key: string; value: string }[] };

test('Colección sin datos fijos', () => {
  expect(carpetas.map(({ name }) => name)).toEqual([
    'Plataforma da de alta un negocio',
    'Administración prepara el recorrido por la API',
    'Comensal pide por la API',
    'Cocina prepara por la API',
    'Caja cobra por la API',
    'Accesos rechazados por la API',
  ]);
  const pines = values.filter(({ key }) => key.startsWith('pin')).map(({ value }) => value);
  expect(pines).toHaveLength(3);
  for (const { name, request } of solicitudes) {
    expect([name, request?.url]).toEqual([
      name,
      expect.stringMatching(
        /^\{\{apiUrl\}\}\/api\/v1\/(?:negocios\/\{\{subdominio(?:Ajeno|Nuevo)?\}\}\/(?!$)|plataforma\/(?:sesion|negocios(?:\/\{\{idNegocioNuevo\}\})?)$)/,
      ),
    ]);
    for (const { key, value } of request?.header ?? [])
      if (key === 'Authorization') expect(value).toMatch(/^Bearer \{\{[A-Za-z]+\}\}$/);
    const texto = JSON.stringify(request);
    for (const pin of pines) expect(texto).not.toContain(pin);
    expect(texto).not.toMatch(/localhost|127\.0\.0\.1|[0-9a-f]{8}-[0-9a-f]{4}-/);
  }
});
