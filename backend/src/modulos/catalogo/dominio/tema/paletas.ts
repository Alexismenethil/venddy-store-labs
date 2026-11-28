import type { ColorHex } from './color';

export interface Paleta {
  nombre: string;
  descripcion: string;
  colores: { fondo: ColorHex; marca: ColorHex; acento: ColorHex };
}

export const PALETAS = {
  venddy: {
    nombre: 'Venddy',
    descripcion: 'La identidad de la plataforma: azul profundo y menta.',
    colores: { fondo: '#F8F6F1', marca: '#123E7C', acento: '#008475' },
  },
  terracota: {
    nombre: 'Terracota',
    descripcion: 'Barro y especias para cocina criolla y parrillas.',
    colores: { fondo: '#FBF4EC', marca: '#9A3412', acento: '#B7791F' },
  },
  bosque: {
    nombre: 'Bosque',
    descripcion: 'Verde hondo y dorado para cafés y heladerías.',
    colores: { fondo: '#F5F2E9', marca: '#1E4D3A', acento: '#A8741A' },
  },
  ciruela: {
    nombre: 'Ciruela',
    descripcion: 'Vino y coral para pastelerías y postres.',
    colores: { fondo: '#FBF6F4', marca: '#6B2140', acento: '#C2553A' },
  },
  oceano: {
    nombre: 'Océano',
    descripcion: 'Petróleo y naranja para cevicherías.',
    colores: { fondo: '#F2F7F7', marca: '#0F4C5C', acento: '#C2410C' },
  },
  carbon: {
    nombre: 'Carbón',
    descripcion: 'Fondo oscuro y amarillo para la noche.',
    colores: { fondo: '#16161A', marca: '#F2B705', acento: '#FF6B4A' },
  },
} as const satisfies Record<string, Paleta>;

export type IdDePaleta = keyof typeof PALETAS;

export const IDS_DE_PALETA = Object.keys(PALETAS) as IdDePaleta[];
