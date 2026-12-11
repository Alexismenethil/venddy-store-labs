import { Asistente } from '../../../src/modulos/asistente/aplicacion/asistente';
import type {
  RepositorioDeConsumo,
  SolicitudAlModelo,
} from '../../../src/modulos/asistente/aplicacion/puertos';
import type { ResumenDeVentas } from '../../../src/modulos/asistente/dominio/lectura';

const HOY = '2026-12-11';
const PALETAS = [
  { id: 'venddy', nombre: 'Venddy' },
  { id: 'oceano', nombre: 'Océano' },
];

class ConsumoEnMemoria implements RepositorioDeConsumo {
  readonly usos = new Map<string, number>();

  async tomar(clave: string, fecha: string, limite: number) {
    const actual = this.usos.get(`${clave}|${fecha}`) ?? 0;
    if (actual >= limite) return null;
    this.usos.set(`${clave}|${fecha}`, actual + 1);
    return actual + 1;
  }

  async devolver(clave: string, fecha: string) {
    const actual = this.usos.get(`${clave}|${fecha}`) ?? 0;
    this.usos.set(`${clave}|${fecha}`, Math.max(0, actual - 1));
  }

  async usadas(clave: string, fecha: string) {
    return this.usos.get(`${clave}|${fecha}`) ?? 0;
  }
}

function crear(respuesta: (solicitud: SolicitudAlModelo) => Promise<unknown>) {
  const consumo = new ConsumoEnMemoria();
  const modelo = { proveedor: 'prueba', generar: jest.fn(respuesta) };
  const mensajes: string[] = [];
  const asistente = new Asistente({
    modelo,
    consumo,
    paletas: PALETAS,
    registrar: (_datos, mensaje) => mensajes.push(mensaje),
    hoy: () => HOY,
  });
  return { asistente, modelo, consumo, mensajes };
}

const REPORTE: ResumenDeVentas = {
  desde: '2026-12-01',
  hasta: '2026-12-07',
  resumen: {
    ventasCentimos: 124_000,
    comprobantes: 80,
    ticketPromedioCentimos: 1550,
    unidades: 150,
  },
  referencia: {
    ventasCentimos: 100_000,
    variaciones: { ventas: 0.24, comprobantes: 0.1, ticketPromedio: 0.13 },
  },
  porDia: [{ fecha: '2026-12-06', ventasCentimos: 40_000, comprobantes: 25 }],
  porHora: [
    { hora: 9, ventasCentimos: 30_000, comprobantes: 20 },
    { hora: 17, ventasCentimos: 52_000, comprobantes: 31 },
  ],
  mediosDePago: [{ medio: 'yape', montoCentimos: 70_000, cobros: 45 }],
  productos: [{ nombre: 'Capuchino', unidades: 40, importeCentimos: 36_000 }],
  anulados: { pedidos: 1, totalCentimos: 900 },
};

test('Cupo diario agotado', async () => {
  const { asistente, modelo, consumo } = crear(async () => ({}));
  consumo.usos.set(`negocio:n1|${HOY}`, 20);

  await expect(asistente.leerVentas('n1', REPORTE)).rejects.toMatchObject({
    tipo: 'limite-alcanzado',
    codigo: 'cupo-de-ia-agotado',
  });
  expect(modelo.generar).not.toHaveBeenCalled();
  expect(await asistente.estado({ tipo: 'negocio', negocioId: 'n1' })).toEqual({
    disponible: true,
    cupo: { usadas: 20, limite: 20, quedan: 0 },
  });
});

test('Proveedor caído sin consumir el cupo', async () => {
  const { asistente, consumo, mensajes } = crear(async () => {
    throw new Error('Gemini respondió 503.');
  });

  await expect(
    asistente.proponerNegocio(
      { tipo: 'alta', correo: 'Sofia@Venddy.test' },
      'Cafetería con postres',
    ),
  ).rejects.toMatchObject({ tipo: 'no-disponible', codigo: 'asistente-sin-respuesta' });
  expect(await consumo.usadas('alta:sofia@venddy.test', HOY)).toBe(0);
  expect(mensajes).toEqual(['Consulta al asistente sin respuesta']);
});

test('Propuesta de negocio desde una descripción', async () => {
  const productos = Array.from({ length: 10 }, (_, indice) => ({
    nombre: `Sánguche ${indice + 1}`,
    descripcion: '  Pan   del día  ',
    tamanos: [{ nombre: 'Clásico', precio: 12.5 }],
  }));
  const { asistente, modelo } = crear(async () => ({
    nombre: ' Café Ñandú ',
    subdominio: 'Café Ñandú del Sur',
    tipo: 'cafeteria',
    paleta: 'inexistente',
    secciones: [
      { nombre: 'Vacía', productos: [] },
      {
        nombre: 'Cafés',
        productos: [
          {
            nombre: 'Latte',
            descripcion: 'Suave.',
            tamanos: [{ nombre: '12 oz', precio: '11.50' }],
          },
          { nombre: 'latte', descripcion: 'Repetido.', tamanos: [{ nombre: 'Vaso', precio: 9 }] },
          {
            nombre: 'Gratis',
            descripcion: 'Sin precio.',
            tamanos: [{ nombre: 'Vaso', precio: 0 }],
          },
        ],
      },
      { nombre: 'Sánguches', productos },
    ],
  }));

  const { resultado, cupo } = await asistente.proponerNegocio(
    { tipo: 'operador', correo: 'lucia@venddy.test' },
    '  Cafetería de especialidad en Barranco,   con sánguches  ',
  );

  expect(modelo.generar.mock.calls[0]?.[0].instrucciones).toContain(
    '«Cafetería de especialidad en Barranco, con sánguches»',
  );
  expect(resultado).toMatchObject({
    nombre: 'Café Ñandú',
    subdominio: 'cafe-nandu-del-sur',
    tipo: 'cafeteria',
    paleta: 'venddy',
  });
  expect(resultado.secciones.map(({ nombre }) => nombre)).toEqual(['Cafés', 'Sánguches']);
  expect(resultado.secciones[0]?.productos).toEqual([
    {
      nombre: 'Latte',
      descripcion: 'Suave.',
      tamanos: [{ nombre: '12 oz', precioCentimos: 1150 }],
    },
  ]);
  expect(resultado.secciones[1]?.productos).toHaveLength(8);
  expect(resultado.secciones[1]?.productos[0]).toEqual({
    nombre: 'Sánguche 1',
    descripcion: 'Pan del día',
    tamanos: [{ nombre: 'Clásico', precioCentimos: 1250 }],
  });
  expect(cupo).toEqual({ usadas: 1, limite: 50, quedan: 49 });
});

test('Lectura de las ventas del periodo', async () => {
  const { asistente, modelo } = crear(async () => ({
    titular: 'Vendiste S/ 1240.00, 24 % más que la semana anterior.',
    hallazgos: ['Las 17:00 son tu mejor hora.', 'El Capuchino lidera.', 'Yape domina.', 'Sobra.'],
    sugerencia: 'Refuerza la barra a las 17:00.',
  }));

  const { resultado, cupo } = await asistente.leerVentas('n1', REPORTE);

  const { instrucciones } = modelo.generar.mock.calls[0]?.[0] ?? { instrucciones: '' };
  expect(instrucciones).toContain('Ventas: S/ 1240.00 en 80 comprobantes');
  expect(instrucciones).toContain('ventas +24 %');
  expect(instrucciones).toContain('Capuchino, 40 u. por S/ 360.00');
  expect(instrucciones).toContain('17:00 con S/ 520.00; 9:00 con S/ 300.00');
  expect(resultado.hallazgos).toEqual([
    'Las 17:00 son tu mejor hora.',
    'El Capuchino lidera.',
    'Yape domina.',
  ]);
  expect(cupo).toEqual({ usadas: 1, limite: 20, quedan: 19 });
});

test('Asistente sin clave del proveedor', async () => {
  const asistente = new Asistente({
    modelo: null,
    consumo: new ConsumoEnMemoria(),
    paletas: PALETAS,
    registrar: () => undefined,
  });
  await expect(asistente.leerVentas('n1', REPORTE)).rejects.toMatchObject({
    codigo: 'asistente-no-disponible',
  });
  await expect(
    asistente.proponerNegocio({ tipo: 'alta', correo: 'a@b.pe' }, 'corto'),
  ).rejects.toMatchObject({ codigo: 'descripcion-no-valida' });
  expect((await asistente.estado({ tipo: 'alta', correo: 'a@b.pe' })).disponible).toBe(false);
});

test('Pregunta al asistente del negocio', async () => {
  const { asistente, modelo } = crear(async () => ({
    respuesta: '  El Capuchino lidera: 40 unidades por S/ 360.00.  ',
  }));

  const { resultado, cupo } = await asistente.responderPregunta('n1', '¿Qué vendí más?', REPORTE);

  const { instrucciones } = modelo.generar.mock.calls[0]?.[0] ?? { instrucciones: '' };
  expect(instrucciones).toContain('Pregunta: ¿Qué vendí más?');
  expect(modelo.generar.mock.calls[0]?.[0]).toMatchObject({ razonamiento: 'bajo' });
  expect(instrucciones).toContain('Capuchino, 40 u. por S/ 360.00');
  expect(resultado).toBe('El Capuchino lidera: 40 unidades por S/ 360.00.');
  expect(cupo).toEqual({ usadas: 1, limite: 20, quedan: 19 });
});
