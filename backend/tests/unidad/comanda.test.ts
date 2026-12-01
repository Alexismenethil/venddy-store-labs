import { estacionPrincipal, estadoDelPedido } from '../../src/modulos/pedidos/dominio/comanda';

test.each([
  [[{ estado: 'pendiente', vistaEn: null }], 'recibido'],
  [[{ estado: 'pendiente', vistaEn: new Date() }], 'en_preparacion'],
  [
    [
      { estado: 'lista', vistaEn: null },
      { estado: 'pendiente', vistaEn: null },
    ],
    'en_preparacion',
  ],
  [[{ estado: 'lista', vistaEn: null }], 'listo'],
] as const)('deduce el estado para las comandas %j', (comandas, esperado) => {
  expect(estadoDelPedido(comandas, 'recibido')).toBe(esperado);
});

test.each(['entregado', 'anulado'] as const)('conserva el estado final %s', (estado) => {
  expect(estadoDelPedido([], estado)).toBe(estado);
});

test('elige la estación activa de menor orden', () => {
  expect(
    estacionPrincipal([
      { id: 'inactiva', orden: 0, activa: false },
      { id: 'segunda', orden: 2, activa: true },
      { id: 'primera', orden: 1, activa: true },
    ])?.id,
  ).toBe('primera');
});

test('ignora las comandas anuladas al recalcular', () => {
  const anulada = { estado: 'anulada', vistaEn: new Date() } as const;
  expect(estadoDelPedido([anulada, { estado: 'lista', vistaEn: null }], 'en_preparacion')).toBe(
    'listo',
  );
  expect(estadoDelPedido([anulada], 'en_preparacion')).toBe('anulado');
});
