import {
  arqueo,
  efectivoEsperado,
  numeroDeNota,
  validarPagos,
} from '../../src/modulos/caja/dominio/operacion';

test('valida un pago mixto y calcula el vuelto sobre su parte en efectivo', () => {
  expect(
    validarPagos(3200, [
      { medio: 'yape', montoCentimos: 2000 },
      { medio: 'efectivo', montoCentimos: 1200, recibidoCentimos: 2000 },
    ]),
  ).toBe(800);
});
test('rechaza una suma incorrecta, medios repetidos y efectivo insuficiente', () => {
  expect(() => validarPagos(3200, [{ medio: 'yape', montoCentimos: 3000 }])).toThrow();
  expect(() =>
    validarPagos(3200, [
      { medio: 'yape', montoCentimos: 1600 },
      { medio: 'yape', montoCentimos: 1600 },
    ]),
  ).toThrow();
  expect(() =>
    validarPagos(3200, [{ medio: 'efectivo', montoCentimos: 3200, recibidoCentimos: 3199 }]),
  ).toThrow();
});
test('arquea el efectivo neto y conserva la observación', () => {
  const esperado = efectivoEsperado({
    fondoCentimos: 10000,
    ingresosCentimos: 1000,
    retirosCentimos: 2000,
    totalesPorMedio: { efectivo: 3000, yape: 9999, plin: 0, tarjeta: 0, transferencia: 0 },
  });
  expect(esperado).toBe(12000);
  expect(arqueo(esperado, 12000, '')).toEqual({
    esperadoCentimos: 12000,
    contadoCentimos: 12000,
    diferenciaCentimos: 0,
    observacion: '',
  });
  expect(() => arqueo(esperado, 11500, '   ')).toThrow();
  expect(arqueo(esperado, 11500, ' Faltó vuelto ')).toMatchObject({
    diferenciaCentimos: -500,
    observacion: 'Faltó vuelto',
  });
});
test('formatea la nota correlativa', () => {
  expect(numeroDeNota(42)).toBe('NV-000042');
});
