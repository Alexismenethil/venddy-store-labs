import {
  ajustarContraste,
  aOklch,
  contraste,
  desdeOklch,
  luminancia,
  mezclar,
  textoSobre,
} from '../../../src/modulos/catalogo/dominio/tema/color';

describe('Color', () => {
  test('mide el contraste WCAG con valores de referencia', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contraste('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contraste('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(luminancia('#FFFFFF')).toBeCloseTo(1, 6);
  });

  test('convierte a OKLCH y vuelve al mismo color', () => {
    for (const hex of ['#123E7C', '#F5C518', '#16161A', '#FBF4EC', '#008475', '#000000']) {
      expect(desdeOklch(aOklch(hex))).toBe(hex);
    }
    expect(aOklch('#FFFFFF').l).toBeCloseTo(1, 3);
  });

  test('lleva al gamut sRGB un color imposible conservando la luminosidad', () => {
    const hex = desdeOklch({ l: 0.7, c: 0.5, h: 2 });

    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(aOklch(hex).l).toBeCloseTo(0.7, 1);
  });

  test('ajusta la luminosidad hasta el contraste pedido y conserva el tono', () => {
    const ajustado = ajustarContraste('#F5C518', ['#FFF8E7'], 4.5);

    expect(contraste(ajustado, '#FFF8E7')).toBeGreaterThanOrEqual(4.5);
    expect(Math.abs(aOklch(ajustado).h - aOklch('#F5C518').h)).toBeLessThan(0.15);
  });

  test('elige blanco, #121212 o negro puro para el texto sobre un relleno', () => {
    expect(textoSobre('#123E7C')).toBe('#FFFFFF');
    expect(textoSobre('#F5C518')).toBe('#121212');
    expect(textoSobre('#777777')).toBe('#000000');
    for (const relleno of ['#777777', '#808080', '#767676', '#5A5A5A']) {
      expect(contraste(textoSobre(relleno), relleno)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('mezcla en sRGB como el navegador', () => {
    expect(mezclar('#FFFFFF', '#000000', 0.5)).toBe('#808080');
    expect(mezclar('#123E7C', '#FFFFFF', 1)).toBe('#123E7C');
  });
});
