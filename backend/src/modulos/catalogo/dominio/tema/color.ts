export type ColorHex = string;

export interface ColorOklch {
  l: number;
  c: number;
  h: number;
}

type Rgb = readonly [number, number, number];

export const NEGRO = '#000000';
export const BLANCO = '#FFFFFF';
const TINTA_OSCURA = '#121212';
const PASO_DE_LUMINOSIDAD = 0.01;

const aLineal = (canal: number) =>
  canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
const aGamma = (canal: number) =>
  canal <= 0.0031308 ? 12.92 * canal : 1.055 * canal ** (1 / 2.4) - 0.055;
const mapear = ([r, g, b]: Rgb, transformar: (canal: number) => number): Rgb => [
  transformar(r),
  transformar(g),
  transformar(b),
];

export const normalizar = (color: ColorHex): ColorHex => color.toUpperCase();

function aRgb(color: ColorHex): Rgb {
  const valor = Number.parseInt(color.slice(1), 16);
  return [((valor >> 16) & 255) / 255, ((valor >> 8) & 255) / 255, (valor & 255) / 255];
}

function desdeRgb(rgb: Rgb): ColorHex {
  const canales = rgb.map((canal) =>
    Math.round(Math.min(1, Math.max(0, canal)) * 255)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${canales.join('')}`.toUpperCase();
}

export function luminancia(color: ColorHex): number {
  const [r, g, b] = mapear(aRgb(color), aLineal);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(primero: ColorHex, segundo: ColorHex): number {
  const [mayor, menor] = [luminancia(primero), luminancia(segundo)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (mayor + 0.05) / (menor + 0.05);
}

export function aOklch(color: ColorHex): ColorOklch {
  const [r, g, b] = mapear(aRgb(color), aLineal);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(a, bb),
    h: Math.atan2(bb, a),
  };
}

function oklchALineal({ l, c, h }: ColorOklch): Rgb {
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const lms = [
    (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    (l - 0.0894841775 * a - 1.291485548 * b) ** 3,
  ] as const;
  const [x, y, z] = lms;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}

const enGamut = (rgb: Rgb) => rgb.every((canal) => canal >= -1e-6 && canal <= 1 + 1e-6);

export function desdeOklch(color: ColorOklch): ColorHex {
  const l = Math.min(1, Math.max(0, color.l));
  let croma = color.c;
  if (!enGamut(oklchALineal({ l, c: croma, h: color.h }))) {
    let [dentro, fuera] = [0, croma];
    for (let intento = 0; intento < 24; intento++) {
      const medio = (dentro + fuera) / 2;
      if (enGamut(oklchALineal({ l, c: medio, h: color.h }))) dentro = medio;
      else fuera = medio;
    }
    croma = dentro;
  }
  return desdeRgb(mapear(oklchALineal({ l, c: croma, h: color.h }), aGamma));
}

export const esClaro = (color: ColorHex) => contraste(NEGRO, color) >= contraste(BLANCO, color);

export function ajustarContraste(
  color: ColorHex,
  debajo: readonly ColorHex[],
  minimo: number,
): ColorHex {
  const cumple = (candidato: ColorHex) =>
    debajo.every((fondo) => contraste(candidato, fondo) >= minimo);
  const original = normalizar(color);
  if (cumple(original)) return original;

  const base = aOklch(original);
  const oscurecer = esClaro(debajo[0] ?? BLANCO);
  for (let paso = 1; paso * PASO_DE_LUMINOSIDAD <= 1; paso++) {
    const l = base.l + (oscurecer ? -paso : paso) * PASO_DE_LUMINOSIDAD;
    const candidato = desdeOklch({ ...base, l });
    if (cumple(candidato)) return candidato;
  }
  return oscurecer ? NEGRO : BLANCO;
}

export function textoSobre(relleno: ColorHex): ColorHex {
  const mejor = [BLANCO, TINTA_OSCURA].sort(
    (a, b) => contraste(b, relleno) - contraste(a, relleno),
  )[0] as ColorHex;
  return contraste(mejor, relleno) >= 4.5 ? mejor : NEGRO;
}

export function mezclar(arriba: ColorHex, abajo: ColorHex, opacidad: number): ColorHex {
  const [ar, ag, ab] = aRgb(arriba);
  const [br, bg, bb] = aRgb(abajo);
  const combinar = (x: number, y: number) => opacidad * x + (1 - opacidad) * y;
  return desdeRgb([combinar(ar, br), combinar(ag, bg), combinar(ab, bb)]);
}
