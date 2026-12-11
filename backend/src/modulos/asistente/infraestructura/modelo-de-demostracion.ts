import type { ModeloDeLenguaje, SolicitudAlModelo } from '../aplicacion/puertos';

const PROPUESTA = {
  nombre: 'Café Aurora',
  subdominio: 'cafe-aurora',
  tipo: 'cafeteria',
  paleta: 'oceano',
  secciones: [
    {
      nombre: 'Cafés',
      productos: [
        {
          nombre: 'Espresso',
          descripcion: 'Doble carga de grano peruano, intenso y aromático.',
          tamanos: [{ nombre: 'Taza', precio: 7 }],
        },
        {
          nombre: 'Capuchino',
          descripcion: 'Espresso con leche cremosa y canela.',
          tamanos: [
            { nombre: '8 oz', precio: 9 },
            { nombre: '12 oz', precio: 11.5 },
          ],
        },
      ],
    },
    {
      nombre: 'Postres',
      productos: [
        {
          nombre: 'Torta de chocolate',
          descripcion: 'Húmeda, con fudge de la casa.',
          tamanos: [{ nombre: 'Tajada', precio: 12 }],
        },
        {
          nombre: 'Cheesecake de maracuyá',
          descripcion: 'Base de galleta y salsa de maracuyá fresca.',
          tamanos: [{ nombre: 'Tajada', precio: 13 }],
        },
      ],
    },
  ],
};

const LECTURA = {
  titular: 'Tu periodo en una mirada.',
  hallazgos: [
    'Tus ventas se concentran en pocas horas: refuerza el equipo en ese tramo.',
    'Tus dos productos más vendidos sostienen buena parte del ingreso.',
  ],
  sugerencia: 'Destaca tu producto estrella en la portada de la carta esta semana.',
};

export class ModeloDeDemostracion implements ModeloDeLenguaje {
  readonly proveedor = 'demostracion';

  async generar({ instrucciones, esquema }: SolicitudAlModelo) {
    const propiedades = (esquema.properties ?? {}) as Record<string, unknown>;
    if ('respuesta' in propiedades) {
      const pregunta = instrucciones.split('\n').at(-1)?.replace('Pregunta: ', '') ?? '';
      return {
        respuesta: `Modo de demostración, sin clave de Gemini. Con la clave respondería «${pregunta}» con las cifras de tu negocio.`,
      };
    }
    return structuredClone('hallazgos' in propiedades ? LECTURA : PROPUESTA);
  }
}
