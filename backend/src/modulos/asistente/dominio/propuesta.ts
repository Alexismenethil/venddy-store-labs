import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { lista, objeto, texto } from './respuesta';

export const MAXIMO_DE_SECCIONES = 6;
export const MAXIMO_DE_PRODUCTOS = 8;
const MAXIMO_DE_TAMANOS = 3;

export interface PaletaParaIa {
  id: string;
  nombre: string;
}

export interface TamanoPropuesto {
  nombre: string;
  precioCentimos: number;
}

export interface ProductoPropuesto {
  nombre: string;
  descripcion: string;
  tamanos: TamanoPropuesto[];
}

export interface PropuestaDeNegocio {
  nombre: string;
  subdominio: string;
  tipo: 'cafeteria' | 'restaurante';
  paleta: string;
  secciones: { nombre: string; productos: ProductoPropuesto[] }[];
}

export function validarDescripcion(descripcion: string) {
  const limpia = descripcion.replace(/\s+/g, ' ').trim();
  if (limpia.length < 10 || limpia.length > 500) {
    throw new ErrorDeDominio(
      'regla-incumplida',
      'descripcion-no-valida',
      'Describe tu negocio en 10 a 500 caracteres.',
    );
  }
  return limpia;
}

export function aSubdominio(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}

function sinRepetir<T>(elementos: T[], nombre: (elemento: T) => string, maximo: number) {
  const vistos = new Set<string>();
  return elementos
    .filter((elemento) => {
      const clave = nombre(elemento).toLowerCase();
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    })
    .slice(0, maximo);
}

function tamanosDe(valor: unknown): TamanoPropuesto[] {
  const tamanos = lista(valor).flatMap((crudo) => {
    const { nombre, precio } = objeto(crudo);
    const precioCentimos = Math.round(Number(precio) * 100);
    if (!Number.isFinite(precioCentimos) || precioCentimos < 100 || precioCentimos > 50_000) {
      return [];
    }
    return [{ nombre: texto(nombre, 40) || 'Único', precioCentimos }];
  });
  return sinRepetir(tamanos, ({ nombre }) => nombre, MAXIMO_DE_TAMANOS);
}

function productosDe(valor: unknown): ProductoPropuesto[] {
  const productos = lista(valor).flatMap((crudo) => {
    const producto = objeto(crudo);
    const nombre = texto(producto.nombre, 80);
    const tamanos = tamanosDe(producto.tamanos);
    if (nombre.length < 2 || tamanos.length === 0) return [];
    return [{ nombre, descripcion: texto(producto.descripcion, 280), tamanos }];
  });
  return sinRepetir(productos, ({ nombre }) => nombre, MAXIMO_DE_PRODUCTOS);
}

export function normalizarPropuesta(
  bruta: unknown,
  paletas: readonly PaletaParaIa[],
): PropuestaDeNegocio {
  const datos = objeto(bruta);
  const nombre = texto(datos.nombre, 80);
  const secciones = lista(datos.secciones)
    .flatMap((cruda) => {
      const seccion = objeto(cruda);
      const nombreDeSeccion = texto(seccion.nombre, 60);
      const productos = productosDe(seccion.productos);
      return nombreDeSeccion && productos.length > 0
        ? [{ nombre: nombreDeSeccion, productos }]
        : [];
    })
    .slice(0, MAXIMO_DE_SECCIONES);
  const subdominio = aSubdominio(texto(datos.subdominio, 63) || nombre);
  if (nombre.length < 2 || secciones.length === 0 || subdominio.length < 3) {
    throw new Error('La propuesta no trae nombre, subdominio ni secciones utilizables.');
  }
  const paleta = paletas.find(({ id }) => id === datos.paleta)?.id ?? paletas[0]?.id ?? 'venddy';
  return {
    nombre,
    subdominio,
    tipo: datos.tipo === 'restaurante' ? 'restaurante' : 'cafeteria',
    paleta,
    secciones,
  };
}

export function esquemaDePropuesta(paletas: readonly PaletaParaIa[]) {
  const tamano = {
    type: 'object',
    properties: {
      nombre: { type: 'string', description: 'Por ejemplo Vaso, 12 oz, Personal o Familiar.' },
      precio: { type: 'number', description: 'Precio en soles, por ejemplo 12.5.' },
    },
    required: ['nombre', 'precio'],
  };
  const producto = {
    type: 'object',
    properties: {
      nombre: { type: 'string' },
      descripcion: { type: 'string', description: 'Una línea apetitosa, sin precio.' },
      tamanos: { type: 'array', items: tamano },
    },
    required: ['nombre', 'descripcion', 'tamanos'],
  };
  return {
    type: 'object',
    properties: {
      nombre: { type: 'string' },
      subdominio: { type: 'string' },
      tipo: { type: 'string', enum: ['cafeteria', 'restaurante'] },
      paleta: { type: 'string', enum: paletas.map(({ id }) => id) },
      secciones: {
        type: 'array',
        items: {
          type: 'object',
          properties: { nombre: { type: 'string' }, productos: { type: 'array', items: producto } },
          required: ['nombre', 'productos'],
        },
      },
    },
    required: ['nombre', 'subdominio', 'tipo', 'paleta', 'secciones'],
  };
}

export function instruccionesDePropuesta(descripcion: string, paletas: readonly PaletaParaIa[]) {
  const opciones = paletas.map(({ id, nombre }) => `${id} (${nombre})`).join(', ');
  return [
    'Eres el asistente de Venddy Store, un sistema de carta QR, pedidos, cocina y caja para negocios de comida en el Perú.',
    'Con la descripción del dueño, propone su negocio listo para abrir:',
    '- nombre: el que dio el dueño o, si no dio uno, uno breve y memorable;',
    '- subdominio: el nombre en minúsculas, sin tildes ni espacios y con guiones;',
    '- tipo: cafeteria para cafés, heladerías, juguerías, creperías y pastelerías; restaurante para lo demás;',
    `- paleta: la que mejor va con el negocio, entre ${opciones};`,
    '- secciones: de 3 a 5, cada una con 3 a 6 productos típicos, con una descripción apetitosa de una línea y de 1 a 3 tamaños con precios en soles realistas para el Perú.',
    'Escribe en español del Perú. No inventes direcciones, teléfonos ni promociones.',
    '',
    `Descripción del dueño: «${descripcion}»`,
  ].join('\n');
}
