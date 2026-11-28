import type { SeccionDeCarta } from '@/componentes/carta/tipos';

const foto = (nombre: string) => `/demo/productos/${nombre}.webp`;

export const FOTO_DE_FONDO_DE_EJEMPLO = foto('capuchino');

export const SECCIONES_DE_EJEMPLO: SeccionDeCarta[] = [
  {
    id: 'dulces',
    nombre: 'Dulces',
    productos: [
      {
        id: 'crepe-de-fresa',
        nombre: 'Crepe de fresa',
        descripcion: 'Masa rosada recién hecha, fresas frescas y un hilo de chocolate blanco.',
        precioCentimos: 1600,
        foto: foto('crepe-de-fresa'),
        disponible: true,
      },
      {
        id: 'copa-oreo',
        nombre: 'Copa Oreo',
        precioCentimos: 1400,
        foto: foto('copa-oreo'),
        disponible: true,
      },
      {
        id: 'banana-split',
        nombre: 'Banana split',
        precioCentimos: 1500,
        foto: foto('banana-split'),
        disponible: true,
      },
      {
        id: 'torta-de-chocolate',
        nombre: 'Torta de chocolate',
        precioCentimos: 1200,
        foto: foto('torta-de-chocolate'),
        disponible: false,
      },
      {
        id: 'alfajores',
        nombre: 'Alfajores de maicena',
        precioCentimos: 600,
        disponible: true,
      },
    ],
  },
  {
    id: 'bebidas',
    nombre: 'Bebidas',
    productos: [
      {
        id: 'capuchino',
        nombre: 'Capuchino',
        descripcion: 'Espresso, leche vaporizada y una capa generosa de espuma.',
        precioCentimos: 900,
        foto: foto('capuchino'),
        disponible: true,
      },
      {
        id: 'frappe-moca',
        nombre: 'Frappé moca',
        precioCentimos: 1300,
        foto: foto('frappe-moca'),
        disponible: true,
      },
      {
        id: 'jugo-de-mango',
        nombre: 'Jugo de mango',
        precioCentimos: 1000,
        foto: foto('jugo-de-mango'),
        disponible: true,
      },
      {
        id: 'batido-de-fresa',
        nombre: 'Batido de fresa',
        precioCentimos: 1100,
        foto: foto('batido-de-fresa'),
        disponible: true,
      },
    ],
  },
  {
    id: 'salados',
    nombre: 'Salados',
    productos: [
      {
        id: 'crepe-hawaiana',
        nombre: 'Crepe hawaiana',
        descripcion: 'Jamón, piña y queso fundido en masa dorada, con salsa de la casa.',
        precioCentimos: 1800,
        foto: foto('crepe-hawaiana'),
        disponible: true,
      },
      {
        id: 'chapla-con-chancho',
        nombre: 'Chapla con chancho',
        precioCentimos: 1400,
        foto: foto('chapla-con-chancho'),
        disponible: true,
      },
      {
        id: 'chapla-con-pollo',
        nombre: 'Chapla con pollo deshilachado',
        precioCentimos: 1200,
        foto: foto('chapla-con-pollo'),
        disponible: true,
      },
      {
        id: 'crepe-de-pollo',
        nombre: 'Crepe de pollo',
        precioCentimos: 1700,
        foto: foto('crepe-de-pollo'),
        disponible: true,
      },
      {
        id: 'aji-de-gallina',
        nombre: 'Ají de gallina',
        precioCentimos: 2200,
        disponible: true,
      },
    ],
  },
];
