import {
  validarOrden,
  validarProducto,
} from '../../src/modulos/catalogo/dominio/administracion/edicion';

const simple = { nombre: 'Simple', precioCentimos: 0, saboresMaximos: 0 };
const base = { seccionId: 'seccion', nombre: 'Torta', tamanos: [simple] };

test('acepta precios gratuitos y rechaza precios fuera del intervalo, nombres repetidos y más de ocho tamaños', () => {
  expect(() => validarProducto(base)).not.toThrow();
  expect(() =>
    validarProducto({ ...base, tamanos: [{ ...simple, precioCentimos: 999999 }] }),
  ).not.toThrow();
  for (const tamanos of [
    [],
    [simple, { ...simple, nombre: ' SIMPLE ' }],
    [{ ...simple, precioCentimos: 1000000 }],
    [{ ...simple, precioCentimos: -1 }],
    Array.from({ length: 9 }, (_, n) => ({ ...simple, nombre: String(n) })),
  ])
    expect(() => validarProducto({ ...base, tamanos })).toThrow();
});

test('un tamaño que admite sabores exige una asignación', () => {
  const copa = { ...base, tamanos: [{ ...simple, saboresMaximos: 2 }] };
  expect(() => validarProducto(copa)).toThrow('Asigna al menos un sabor');
  expect(() => validarProducto({ ...copa, saborIds: ['fresa'] })).not.toThrow();
});

test('cada orden cubre todos los ids una sola vez', () => {
  expect(() => validarOrden(['b', 'a'], ['a', 'b'])).not.toThrow();
  for (const ids of [['a'], ['a', 'a'], ['a', 'c']])
    expect(() => validarOrden(ids, ['a', 'b'])).toThrow();
});
