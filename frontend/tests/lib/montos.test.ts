import { centimosDesdeSoles, textoDeSoles } from '@/lib/montos';

test.each([
  ['0', 0],
  ['100.00', 10000],
  ['12,50', 1250],
  ['.5', 50],
  ['01.2', 120],
])('convierte %s a céntimos', (texto, resultado) => {
  expect(centimosDesdeSoles(texto as string)).toBe(resultado);
});
test.each(['', '-5', '1e3', '1.002', '99999999999999999', '1,000.00'])(
  'rechaza %s sin redondear',
  (texto) => {
    expect(centimosDesdeSoles(texto)).toBeNull();
  },
);
test('escribe el monto sin perder centavos', () => expect(textoDeSoles(105)).toBe('1.05'));
