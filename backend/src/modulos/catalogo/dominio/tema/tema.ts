import type { TipoDeNegocio } from '../../../../compartido/dominio/tipo-de-negocio';
import {
  ajustarContraste,
  aOklch,
  BLANCO,
  type ColorHex,
  contraste,
  desdeOklch,
  esClaro,
  luminancia,
  mezclar,
  NEGRO,
  normalizar,
  textoSobre,
} from './color';
import { type IdDePaleta, PALETAS } from './paletas';

export const TIPOGRAFIAS = {
  editorial: { display: 'Playfair Display', texto: 'Montserrat' },
  moderna: { display: 'Bricolage Grotesque', texto: 'Inter' },
  clasica: { display: 'Cormorant Garamond', texto: 'Source Sans 3' },
  redonda: { display: 'Fredoka', texto: 'Nunito' },
} as const;

export type IdDeTipografia = keyof typeof TIPOGRAFIAS;
export type FormaDeFoto = 'arco' | 'redondeada' | 'recta';
export type EstiloDeFondo = 'liso' | 'papel' | 'foto';

export interface PreferenciasDeTema {
  paleta?: IdDePaleta;
  colores?: { fondo?: ColorHex; marca?: ColorHex; acento?: ColorHex };
  tipografia?: IdDeTipografia;
  formaDeFoto?: FormaDeFoto;
  estiloDeFondo?: EstiloDeFondo;
}

export interface ColoresDelTema {
  fondo: ColorHex;
  superficie: ColorHex;
  tinta: ColorHex;
  tintaSuave: ColorHex;
  linea: ColorHex;
  marca: ColorHex;
  sobreMarca: ColorHex;
  marcaTexto: ColorHex;
  acento: ColorHex;
  sobreAcento: ColorHex;
}

export interface TemaResuelto {
  paleta: IdDePaleta;
  colores: ColoresDelTema;
  tipografia: { id: IdDeTipografia; display: string; texto: string };
  formaDeFoto: FormaDeFoto;
  estiloDeFondo: EstiloDeFondo;
  grano: { color: ColorHex; opacidad: number };
  velo: number;
}

export interface Ajuste {
  color: keyof ColoresDelTema;
  original: ColorHex;
  final: ColorHex;
  motivo: string;
}

export interface ResultadoDelTema {
  tema: TemaResuelto;
  ajustes: Ajuste[];
}

const MINIMO_DE_TINTA = 7;
const MINIMO_DE_TEXTO = 4.5;
const MINIMO_DE_ACENTO = 3;
const OPACIDAD_DEL_GRANO = 0.04;

export function resolverTema(
  preferencias: PreferenciasDeTema = {},
  tipo: TipoDeNegocio = 'cafeteria',
): ResultadoDelTema {
  const paleta = preferencias.paleta ?? 'venddy';
  const estiloDeFondo = preferencias.estiloDeFondo ?? 'liso';
  const tipografia = preferencias.tipografia ?? 'editorial';
  const elegidos = { ...PALETAS[paleta].colores, ...definidos(preferencias.colores) };
  const [fondoElegido, marca, acentoElegido] = [
    elegidos.fondo,
    elegidos.marca,
    elegidos.acento,
  ].map(normalizar) as [ColorHex, ColorHex, ColorHex];

  const fondo = fondoQueAdmiteTinta(fondoElegido, estiloDeFondo);
  const debajo = fondosDondeSePinta(fondo, estiloDeFondo);
  const colores = pintarConSuperficie(fondo, debajo, marca, acentoElegido);

  const ajustes: Ajuste[] = [
    ajuste('fondo', fondoElegido, fondo, 'El fondo no admitía texto con contraste de 7:1.'),
    ajuste('marcaTexto', marca, colores.marcaTexto, 'La marca como texto no alcanzaba 4,5:1.'),
    ajuste('acento', acentoElegido, colores.acento, 'El acento no alcanzaba 3:1.'),
  ].filter((cambio): cambio is Ajuste => cambio !== undefined);

  return {
    tema: {
      paleta,
      colores,
      tipografia: { id: tipografia, ...TIPOGRAFIAS[tipografia] },
      formaDeFoto: preferencias.formaDeFoto ?? (tipo === 'restaurante' ? 'redondeada' : 'arco'),
      estiloDeFondo,
      grano: {
        color: colorDelGrano(fondo),
        opacidad: estiloDeFondo === 'papel' ? OPACIDAD_DEL_GRANO : 0,
      },
      velo: estiloDeFondo === 'foto' ? veloLegible(colores) : 0,
    },
    ajustes,
  };
}

function definidos(colores: PreferenciasDeTema['colores'] = {}) {
  return Object.fromEntries(Object.entries(colores).filter(([, valor]) => valor !== undefined));
}

const colorDelGrano = (fondo: ColorHex) => (esClaro(fondo) ? NEGRO : BLANCO);

function fondosDondeSePinta(fondo: ColorHex, estilo: EstiloDeFondo): ColorHex[] {
  return estilo === 'papel'
    ? [fondo, mezclar(colorDelGrano(fondo), fondo, OPACIDAD_DEL_GRANO)]
    : [fondo];
}

function admiteTinta(fondo: ColorHex, estilo: EstiloDeFondo): boolean {
  const debajo = fondosDondeSePinta(fondo, estilo);
  return [NEGRO, BLANCO].some((extremo) =>
    debajo.every((color) => contraste(extremo, color) >= MINIMO_DE_TINTA),
  );
}

function fondoQueAdmiteTinta(fondo: ColorHex, estilo: EstiloDeFondo): ColorHex {
  if (admiteTinta(fondo, estilo)) return fondo;
  const base = aOklch(fondo);
  const aclarar = esClaro(fondo);
  for (let paso = 1; paso <= 100; paso++) {
    const candidato = desdeOklch({ ...base, l: base.l + (aclarar ? paso : -paso) / 100 });
    if (admiteTinta(candidato, estilo)) return candidato;
  }
  return aclarar ? BLANCO : NEGRO;
}

function pintarConSuperficie(
  fondo: ColorHex,
  debajo: ColorHex[],
  marca: ColorHex,
  acento: ColorHex,
): ColoresDelTema {
  const base = aOklch(fondo);
  const superficie = desdeOklch({ ...base, l: base.l + (esClaro(fondo) ? 0.02 : 0.045) });
  const conSuperficie = pintar(fondo, [...debajo, superficie], superficie, marca, acento);
  return cumpleSobre(conSuperficie, [...debajo, superficie])
    ? conSuperficie
    : pintar(fondo, debajo, fondo, marca, acento);
}

function pintar(
  fondo: ColorHex,
  debajo: ColorHex[],
  superficie: ColorHex,
  marca: ColorHex,
  acentoElegido: ColorHex,
): ColoresDelTema {
  const tonoDeMarca = aOklch(marca);
  const inicioDeTinta = desdeOklch({
    l: esClaro(fondo) ? 0.24 : 0.95,
    c: Math.min(tonoDeMarca.c, 0.03),
    h: tonoDeMarca.h,
  });
  const tinta = ajustarContraste(inicioDeTinta, debajo, MINIMO_DE_TINTA);
  const tonoDeTinta = aOklch(tinta);
  const tintaSuave = ajustarContraste(
    desdeOklch({ ...tonoDeTinta, l: tonoDeTinta.l * 0.62 + aOklch(fondo).l * 0.38 }),
    debajo,
    MINIMO_DE_TEXTO,
  );
  const acento = ajustarContraste(acentoElegido, debajo, MINIMO_DE_ACENTO);
  return {
    fondo,
    superficie,
    tinta,
    tintaSuave,
    linea: mezclar(tinta, fondo, 0.16),
    marca,
    sobreMarca: textoSobre(marca),
    marcaTexto: ajustarContraste(marca, debajo, MINIMO_DE_TEXTO),
    acento,
    sobreAcento: textoSobre(acento),
  };
}

function cumpleSobre(colores: ColoresDelTema, debajo: ColorHex[]): boolean {
  return debajo.every(
    (color) =>
      contraste(colores.tinta, color) >= MINIMO_DE_TINTA &&
      contraste(colores.tintaSuave, color) >= MINIMO_DE_TEXTO &&
      contraste(colores.marcaTexto, color) >= MINIMO_DE_TEXTO &&
      contraste(colores.acento, color) >= MINIMO_DE_ACENTO,
  );
}

function veloLegible(colores: ColoresDelTema): number {
  const roles: [ColorHex, number][] = [
    [colores.tinta, MINIMO_DE_TINTA],
    [colores.tintaSuave, MINIMO_DE_TEXTO],
    [colores.marcaTexto, MINIMO_DE_TEXTO],
    [colores.acento, MINIMO_DE_ACENTO],
  ];
  for (let centesimas = 50; centesimas < 100; centesimas++) {
    const opacidad = centesimas / 100;
    const extremos = [NEGRO, BLANCO].map((foto) => mezclar(colores.fondo, foto, opacidad));
    const legible = roles.every(([rol, minimo]) => {
      const lados = extremos.map((color) => luminancia(color) > luminancia(rol));
      const mismoLado = lados.every((lado) => lado === lados[0]);
      return mismoLado && extremos.every((color) => contraste(rol, color) >= minimo);
    });
    if (legible) return opacidad;
  }
  return 1;
}

function ajuste(
  color: Ajuste['color'],
  original: ColorHex,
  final: ColorHex,
  motivo: string,
): Ajuste | undefined {
  return original === final ? undefined : { color, original, final, motivo };
}
