import {
  hoyEnLima,
  validarPagadoHasta,
  vigenciaDe,
} from '../../../src/modulos/plataforma/dominio/vigencia';

test('Vigencia según la fecha de pago', () => {
  const hoy = hoyEnLima(new Date('2026-12-12T04:30:00Z'));

  expect(hoy).toBe('2026-12-11');
  expect(['10', '11', '18', '19'].map((dia) => vigenciaDe(`2026-12-${dia}`, hoy))).toEqual([
    'vencido',
    'por-vencer',
    'por-vencer',
    'al-dia',
  ]);
});

test('el año de vigencia termina el último día de febrero en un año no bisiesto', () => {
  expect(() => validarPagadoHasta('2029-02-28', '2028-02-29', '2028-02-29')).not.toThrow();
  expect(() => validarPagadoHasta('2029-03-01', '2028-02-29', '2028-02-29')).toThrow();
  expect(() => validarPagadoHasta('2028-02-30', '2028-02-29', '2028-02-29')).toThrow();
});
