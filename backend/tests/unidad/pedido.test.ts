import { Pedido } from '../../src/modulos/pedidos/dominio/pedido';

const copa = {
  id: 'copa',
  nombre: 'Copa Oreo',
  disponible: true,
  tamanos: [
    {
      id: 'mediana',
      nombre: '2 sabores',
      disponible: true,
      saboresMaximos: 2,
      precioCentimos: 1300,
    },
  ],
  sabores: ['fresa', 'lucuma', 'vainilla'].map((id) => ({ id, nombre: id, disponible: true })),
  toppings: [
    { id: 'galleta', nombre: 'Galleta', incluido: true, precioCentimos: 100, disponible: true },
    { id: 'fudge', nombre: 'Fudge', incluido: false, precioCentimos: 200, disponible: true },
  ],
};
const linea = {
  productoId: 'copa',
  tamanoId: 'mediana',
  cantidad: 2,
  nota: '',
  saborIds: ['fresa', 'lucuma'],
  toppingIds: ['fudge'],
};
const oferta = new Map([['copa', copa]]);

test('calcula los importes y guarda las opciones incluidas sin cobrarlas', () => {
  const pedido = Pedido.crear([linea], oferta);
  expect(pedido.totalCentimos).toBe(3000);
  expect(pedido.lineas[0]).toMatchObject({
    precioUnitarioCentimos: 1500,
    subtotalCentimos: 3000,
    toppings: [
      { id: 'galleta', incluido: true, precioCentimos: 0 },
      { id: 'fudge', incluido: false, precioCentimos: 200 },
    ],
  });
});

test.each([
  [{ productoId: 'otro' }, 'producto-no-disponible'],
  [{ tamanoId: 'otro' }, 'tamano-no-disponible'],
  [{ saborIds: [] }, 'sabores-fuera-de-rango'],
  [{ saborIds: ['fresa', 'lucuma', 'vainilla'] }, 'sabores-fuera-de-rango'],
  [{ saborIds: ['fresa', 'fresa'] }, 'sabores-fuera-de-rango'],
  [{ saborIds: ['inexistente'] }, 'opcion-no-disponible'],
  [{ toppingIds: ['otro'] }, 'opcion-no-disponible'],
  [{ toppingIds: ['fudge', 'fudge'] }, 'opcion-no-disponible'],
])('identifica la línea rechazada con el motivo %j', (cambio, motivo) => {
  expect(() => Pedido.crear([linea, { ...linea, ...cambio }], oferta)).toThrow(
    expect.objectContaining({ lineas: [{ indice: 1, motivo }] }),
  );
});
