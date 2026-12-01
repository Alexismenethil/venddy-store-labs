import { contraste, mezclar } from '../../../src/modulos/catalogo/dominio/tema/color';
import { IDS_DE_PALETA, PALETAS } from '../../../src/modulos/catalogo/dominio/tema/paletas';
import {
  type EstiloDeFondo,
  type PreferenciasDeTema,
  resolverTema,
  type TemaResuelto,
} from '../../../src/modulos/catalogo/dominio/tema/tema';

const MINIMOS_SOBRE_EL_FONDO = [
  ['tinta', 7],
  ['tintaSuave', 4.5],
  ['marcaTexto', 4.5],
  ['acento', 3],
] as const;

function incumplimientos({ colores, grano }: TemaResuelto): string[] {
  const debajo = [colores.fondo, colores.superficie];
  if (grano.opacidad > 0) debajo.push(mezclar(grano.color, colores.fondo, grano.opacidad));

  const fallas = debajo.flatMap((fondo) =>
    MINIMOS_SOBRE_EL_FONDO.filter(([rol, minimo]) => contraste(colores[rol], fondo) < minimo).map(
      ([rol]) => `${rol} sobre ${fondo}`,
    ),
  );
  if (contraste(colores.sobreMarca, colores.marca) < 4.5) fallas.push('sobreMarca');
  if (contraste(colores.sobreAcento, colores.acento) < 4.5) fallas.push('sobreAcento');
  return fallas;
}

function aleatorio(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Tema Venddy por defecto', () => {
  test('Preferencias vacías', () => {
    const { tema, ajustes } = resolverTema();

    expect(tema).toMatchObject({
      paleta: 'venddy',
      tipografia: { id: 'editorial' },
      formaDeFoto: 'arco',
      estiloDeFondo: 'liso',
    });
    expect(ajustes).toEqual([]);
  });
});

test('Restaurante sin preferencias', () => {
  expect(resolverTema({}, 'restaurante').tema).toMatchObject({
    paleta: 'venddy',
    tipografia: { id: 'editorial' },
    estiloDeFondo: 'liso',
    formaDeFoto: 'redondeada',
  });
});

test('Elección parcial del negocio', () => {
  expect(resolverTema({ paleta: 'oceano' }, 'cafeteria').tema).toMatchObject({
    paleta: 'oceano',
    tipografia: { id: 'editorial' },
    estiloDeFondo: 'liso',
    formaDeFoto: 'arco',
  });
  expect(resolverTema({ formaDeFoto: 'recta' }, 'restaurante').tema.formaDeFoto).toBe('recta');
});

describe('Paletas predefinidas', () => {
  test('Paletas sin ajustes', () => {
    expect(IDS_DE_PALETA).toEqual(['venddy', 'terracota', 'bosque', 'ciruela', 'oceano', 'carbon']);
    for (const paleta of IDS_DE_PALETA) {
      const { tema, ajustes } = resolverTema({ paleta });

      expect(ajustes).toEqual([]);
      expect(incumplimientos(tema)).toEqual([]);
    }
  });
});

describe('Colores propios del negocio', () => {
  test('Color propio aplicado', () => {
    const { tema } = resolverTema({ paleta: 'bosque', colores: { marca: '#7A1F5C' } });

    expect(tema.colores.marca).toBe('#7A1F5C');
    expect(tema.colores.fondo).toBe(PALETAS.bosque.colores.fondo);
    expect(tema.colores.acento).toBe(PALETAS.bosque.colores.acento);
  });
});

describe('Contraste garantizado', () => {
  test('Amarillo sobre crema', () => {
    const { tema } = resolverTema({ colores: { fondo: '#FFF8E7', marca: '#F5C518' } });

    expect(tema.colores.marca).toBe('#F5C518');
    expect(tema.colores.sobreMarca).toBe('#121212');
    expect(tema.colores.marcaTexto).not.toBe('#F5C518');
    expect(contraste(tema.colores.marcaTexto, '#FFF8E7')).toBeGreaterThanOrEqual(4.5);
    expect(incumplimientos(tema)).toEqual([]);
  });

  test('Fondo oscuro', () => {
    const { tema } = resolverTema({ colores: { fondo: '#16161A' } });

    expect(contraste(tema.colores.tinta, '#16161A')).toBeGreaterThanOrEqual(7);
    expect(contraste(tema.colores.tinta, '#FFFFFF')).toBeLessThan(
      contraste(tema.colores.tinta, '#000000'),
    );
    expect(incumplimientos(tema)).toEqual([]);
  });

  test('Fondo de tono medio', () => {
    const { tema, ajustes } = resolverTema({ colores: { fondo: '#808080' } });

    expect(tema.colores.fondo).not.toBe('#808080');
    expect(contraste(tema.colores.tinta, tema.colores.fondo)).toBeGreaterThanOrEqual(7);
    expect(ajustes).toContainEqual(
      expect.objectContaining({ color: 'fondo', original: '#808080', final: tema.colores.fondo }),
    );
  });

  test('Combinaciones al azar', () => {
    const azar = aleatorio(20261128);
    const color = () =>
      `#${Math.floor(azar() * 0x1000000)
        .toString(16)
        .padStart(6, '0')
        .toUpperCase()}`;
    const estilos: EstiloDeFondo[] = ['liso', 'papel', 'foto'];
    const casos: PreferenciasDeTema[] = [
      { colores: { marca: '#777777' } },
      { colores: { acento: '#777777' } },
      { colores: { fondo: '#777777', marca: '#777777', acento: '#777777' } },
      { colores: { fondo: '#000000', marca: '#000000', acento: '#000000' } },
      { colores: { fondo: '#FFFFFF', marca: '#FFFFFF', acento: '#FFFFFF' } },
    ];
    for (let indice = 0; indice < 500; indice++) {
      casos.push({
        colores: { fondo: color(), marca: color(), acento: color() },
        estiloDeFondo: estilos[indice % estilos.length],
      });
    }

    const fallidos = casos
      .map((preferencias) => ({
        preferencias,
        fallas: incumplimientos(resolverTema(preferencias).tema),
      }))
      .filter(({ fallas }) => fallas.length > 0);

    expect(fallidos).toEqual([]);
  });
});

describe('Ajustes informados', () => {
  test('Ajuste reportado', () => {
    const { ajustes } = resolverTema({ colores: { fondo: '#FFF8E7', marca: '#F5C518' } });
    const ajuste = ajustes.find(({ color }) => color === 'marcaTexto');

    expect(ajuste).toMatchObject({ original: '#F5C518', motivo: expect.any(String) });
    expect(contraste(ajuste?.final ?? '#F5C518', '#FFF8E7')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Opciones de estilo', () => {
  test('Estilo elegido', () => {
    const { tema } = resolverTema({
      tipografia: 'redonda',
      formaDeFoto: 'recta',
      estiloDeFondo: 'liso',
    });

    expect(tema.tipografia).toEqual({ id: 'redonda', display: 'Fredoka', texto: 'Nunito' });
    expect(tema.formaDeFoto).toBe('recta');
    expect(tema.estiloDeFondo).toBe('liso');
    expect(tema.grano.opacidad).toBe(0);
    expect(tema.velo).toBe(0);
  });
});

describe('Fondo con foto legible', () => {
  test('Velo sobre una foto', () => {
    for (const paleta of IDS_DE_PALETA) {
      const { colores, velo } = resolverTema({ paleta, estiloDeFondo: 'foto' }).tema;

      expect(velo).toBeGreaterThan(0);
      expect(velo).toBeLessThanOrEqual(1);
      for (const foto of ['#000000', '#FFFFFF', '#808080']) {
        const fondoVisible = mezclar(colores.fondo, foto, velo);
        for (const [rol, minimo] of MINIMOS_SOBRE_EL_FONDO) {
          expect(contraste(colores[rol], fondoVisible)).toBeGreaterThanOrEqual(minimo);
        }
      }
    }
  });
});
