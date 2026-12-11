/** @jest-environment node */
import { NextRequest } from 'next/server';
import { sugerirSubdominio } from '@/lib/subdominio';
import { proxy } from '@/proxy';

const solicitud = (host: string, ruta = '/') =>
  new NextRequest(`http://localhost:3000${ruta}`, { headers: { host } });

test('Plataforma fuera del dominio raíz', () => {
  for (const ruta of ['/plataforma', '/crear']) {
    expect(proxy(solicitud('dulce-portal.localhost:3000', ruta)).status).toBe(404);
    expect(proxy(solicitud('localhost:3000', ruta)).headers.get('x-middleware-next')).toBe('1');
  }
});

test('sugiere un subdominio sin marcas ni guiones en los extremos', () => {
  expect(sugerirSubdominio('  Café Ñandú & Té — ')).toBe('cafe-nandu-te');
  expect(sugerirSubdominio(`${'a'.repeat(62)} Té`)).toBe('a'.repeat(62));
  expect(sugerirSubdominio('a'.repeat(70))).toHaveLength(63);
});

test('Subdominio reservado', () => {
  for (const reservado of ['www', 'api', 'admin', 'app']) {
    expect(proxy(solicitud(`${reservado}.localhost:3000`)).headers.get('x-middleware-next')).toBe(
      '1',
    );
  }
});

test('quita el puerto, normaliza el host y conserva la consulta en la reescritura', () => {
  const destino = proxy(solicitud('DULCE-PORTAL.localhost:3000', '/?producto=123')).headers.get(
    'x-middleware-rewrite',
  );
  expect(destino).toBe('http://localhost:3000/carta/dulce-portal?producto=123');
});

test('solo reescribe la portada de un negocio del dominio exacto', () => {
  for (const host of [
    'localhost',
    'externo.localhost.test',
    'varios.niveles.localhost',
    'mal-.localhost',
  ]) {
    expect(proxy(solicitud(host)).headers.get('x-middleware-next')).toBe('1');
  }
  expect(
    proxy(solicitud('dulce-portal.localhost', '/guia-visual')).headers.get('x-middleware-next'),
  ).toBe('1');
});

test('admite un dominio raíz configurado con varias etiquetas', () => {
  jest.replaceProperty(process, 'env', { ...process.env, DOMINIO_RAIZ: 'venddy.store' });
  expect(proxy(solicitud('cafe-alameda.venddy.store')).headers.get('x-middleware-rewrite')).toBe(
    'http://localhost:3000/carta/cafe-alameda',
  );
  jest.restoreAllMocks();
});
