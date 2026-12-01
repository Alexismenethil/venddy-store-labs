import { ResumidorSha256 } from '../../src/compartido/infraestructura/credenciales';
import { deltaDelAjuste, huellaDelAjuste } from '../../src/modulos/inventario/dominio/ajuste';

test('calcula deltas de conteo, entrada y merma sobre el stock real', () => {
  expect(deltaDelAjuste(12, { tipo: 'conteo', cantidad: 9 })).toBe(-3);
  expect(deltaDelAjuste(12, { tipo: 'conteo', cantidad: 12 })).toBe(0);
  expect(deltaDelAjuste(12, { tipo: 'entrada', cantidad: 8 })).toBe(8);
  expect(deltaDelAjuste(12, { tipo: 'merma', cantidad: 12 })).toBe(-12);
  expect(() => deltaDelAjuste(2, { tipo: 'merma', cantidad: 3 })).toThrow('Solo quedan');
});

test('la huella del ajuste incluye el artículo, el tipo, la cantidad y la nota', () => {
  const ajuste = { tipo: 'entrada', cantidad: 8, nota: 'Entrega' } as const;
  const sha256 = new ResumidorSha256();
  const resumir = (valor: string) => sha256.resumir(valor);
  const huella = huellaDelAjuste('existencia-1', ajuste, resumir);
  expect(huella).toMatch(/^[a-f0-9]{64}$/);
  expect(huellaDelAjuste('existencia-1', { ...ajuste }, resumir)).toBe(huella);
  expect(huellaDelAjuste('existencia-2', ajuste, resumir)).not.toBe(huella);
  expect(huellaDelAjuste('existencia-1', { ...ajuste, nota: 'Otra entrega' }, resumir)).not.toBe(
    huella,
  );
});
