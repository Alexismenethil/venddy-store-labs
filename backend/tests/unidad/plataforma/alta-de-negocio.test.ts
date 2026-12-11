import { validarAltaDeNegocio } from '../../../src/modulos/plataforma/dominio/alta-de-negocio';

const alta = {
  nombre: '  La Esquina  ',
  subdominio: 'la-esquina',
  tipo: 'restaurante',
  administrador: { nombre: 'Rosa', pin: '482913' },
} as const;

test.each([
  'www',
  'api',
  'app',
  'admin',
  'plataforma',
  'soporte',
  'ayuda',
  'correo',
  'mail',
  'estado',
  'docs',
  'cdn',
])('reserva el subdominio %s', (subdominio) => {
  expect(() => validarAltaDeNegocio({ ...alta, subdominio })).toThrow(
    expect.objectContaining({ codigo: 'subdominio-reservado' }),
  );
});

test('recorta el nombre y conserva el tipo y los datos del administrador', () => {
  expect(validarAltaDeNegocio(alta)).toEqual({ ...alta, nombre: 'La Esquina' });
  expect(validarAltaDeNegocio({ ...alta, tipo: 'cafeteria' }).tipo).toBe('cafeteria');
});

test.each([
  { nombre: ' a ' },
  { nombre: 'a'.repeat(81) },
  { subdominio: 'Sin formato' },
  { tipo: 'otro' },
])('rechaza un alta con datos inválidos %o', (cambio) => {
  expect(() => validarAltaDeNegocio({ ...alta, ...cambio })).toThrow(
    expect.objectContaining({ codigo: 'solicitud-invalida' }),
  );
});
