import type { TipoDeNegocio } from '../src/compartido/dominio/tipo-de-negocio';
import type { PreferenciasDeTema } from '../src/modulos/catalogo';

export interface ProductoDeDemostracion {
  clave: string;
  nombre: string;
  descripcion?: string;
  foto?: string;
  disponible?: boolean;
  tamanos: { nombre: string; precio: number; sabores?: number }[];
  sabores?: string[];
  toppings?: { clave: string; incluido?: boolean }[];
}

export interface NegocioDeDemostracion {
  subdominio: string;
  nombre: string;
  tipo: TipoDeNegocio;
  tema: PreferenciasDeTema;
  sabores: { clave: string; nombre: string }[];
  toppings: { clave: string; nombre: string; precio: number }[];
  secciones: { clave: string; nombre: string; productos: ProductoDeDemostracion[] }[];
  existencias: { producto?: string; topping?: string; cantidad: number }[];
}

const TODOS_LOS_SABORES = ['fresa', 'lucuma', 'chocolate', 'vainilla', 'maracuya'];

export const NEGOCIOS_DE_DEMOSTRACION: NegocioDeDemostracion[] = [
  {
    subdominio: 'dulce-portal',
    nombre: 'Dulce Portal',
    tipo: 'cafeteria',
    tema: { paleta: 'oceano' },
    sabores: [
      { clave: 'fresa', nombre: 'Fresa' },
      { clave: 'lucuma', nombre: 'Lúcuma' },
      { clave: 'chocolate', nombre: 'Chocolate' },
      { clave: 'vainilla', nombre: 'Vainilla' },
      { clave: 'maracuya', nombre: 'Maracuyá' },
    ],
    toppings: [
      { clave: 'crema', nombre: 'Crema chantilly', precio: 150 },
      { clave: 'fudge', nombre: 'Fudge de chocolate', precio: 200 },
      { clave: 'galleta', nombre: 'Galleta de chocolate', precio: 200 },
      { clave: 'fresas', nombre: 'Fresas frescas', precio: 300 },
    ],
    secciones: [
      {
        clave: 'crepes-dulces',
        nombre: 'Crepes dulces',
        productos: [
          {
            clave: 'crepe-de-fresa',
            nombre: 'Crepe de fresa',
            descripcion: 'Masa rosada recién hecha, fresas frescas y un hilo de chocolate blanco.',
            foto: 'crepe-de-fresa',
            tamanos: [
              { nombre: 'Simple', precio: 1600 },
              { nombre: 'Doble', precio: 2400 },
            ],
            toppings: [{ clave: 'crema', incluido: true }, { clave: 'fudge' }, { clave: 'fresas' }],
          },
          {
            clave: 'crepe-tropical',
            nombre: 'Crepe tropical',
            foto: 'crepe-tropical',
            tamanos: [{ nombre: 'Simple', precio: 1700 }],
            toppings: [{ clave: 'crema', incluido: true }],
          },
        ],
      },
      {
        clave: 'helados',
        nombre: 'Helados',
        productos: [
          {
            clave: 'copa-oreo',
            nombre: 'Copa Oreo',
            descripcion: 'Helado artesanal con galleta de chocolate triturada y crema batida.',
            foto: 'copa-oreo',
            tamanos: [
              { nombre: '1 sabor', precio: 900, sabores: 1 },
              { nombre: '2 sabores', precio: 1300, sabores: 2 },
              { nombre: '3 sabores', precio: 1600, sabores: 3 },
            ],
            sabores: TODOS_LOS_SABORES,
            toppings: [{ clave: 'galleta', incluido: true }, { clave: 'fudge' }],
          },
          {
            clave: 'banana-split',
            nombre: 'Banana split',
            foto: 'banana-split',
            tamanos: [{ nombre: 'Clásico', precio: 1500, sabores: 3 }],
            sabores: TODOS_LOS_SABORES,
            toppings: [
              { clave: 'crema', incluido: true },
              { clave: 'fudge', incluido: true },
            ],
          },
          {
            clave: 'torta-de-chocolate',
            nombre: 'Torta de chocolate',
            foto: 'torta-de-chocolate',
            disponible: false,
            tamanos: [{ nombre: 'Tajada', precio: 1200 }],
          },
        ],
      },
      {
        clave: 'salados',
        nombre: 'Salados',
        productos: [
          {
            clave: 'crepe-hawaiana',
            nombre: 'Crepe hawaiana',
            descripcion: 'Jamón, piña y queso fundido en masa dorada, con salsa de la casa.',
            foto: 'crepe-hawaiana',
            tamanos: [{ nombre: 'Simple', precio: 1800 }],
          },
          {
            clave: 'crepe-de-pollo',
            nombre: 'Crepe de pollo',
            foto: 'crepe-de-pollo',
            tamanos: [{ nombre: 'Simple', precio: 1700 }],
          },
          {
            clave: 'chapla-con-chancho',
            nombre: 'Chapla con chancho',
            foto: 'chapla-con-chancho',
            tamanos: [{ nombre: 'Unidad', precio: 1400 }],
          },
          {
            clave: 'aji-de-gallina',
            nombre: 'Ají de gallina',
            tamanos: [{ nombre: 'Plato', precio: 2200 }],
          },
        ],
      },
      {
        clave: 'bebidas',
        nombre: 'Bebidas',
        productos: [
          {
            clave: 'jugo-de-mango',
            nombre: 'Jugo de mango',
            foto: 'jugo-de-mango',
            tamanos: [
              { nombre: 'Vaso', precio: 1000 },
              { nombre: 'Jarra', precio: 2400 },
            ],
          },
          {
            clave: 'batido-de-fresa',
            nombre: 'Batido de fresa',
            foto: 'batido-de-fresa',
            tamanos: [{ nombre: 'Vaso', precio: 1100 }],
          },
        ],
      },
    ],
    existencias: [
      { producto: 'torta-de-chocolate', cantidad: 12 },
      { topping: 'fresas', cantidad: 100 },
    ],
  },
  {
    subdominio: 'cafe-alameda',
    nombre: 'Café Alameda',
    tipo: 'cafeteria',
    tema: {
      paleta: 'carbon',
      tipografia: 'moderna',
      formaDeFoto: 'redondeada',
      estiloDeFondo: 'liso',
    },
    sabores: [],
    toppings: [
      { clave: 'shot', nombre: 'Shot de espresso', precio: 300 },
      { clave: 'crema', nombre: 'Crema chantilly', precio: 150 },
      { clave: 'almendras', nombre: 'Leche de almendras', precio: 250 },
    ],
    secciones: [
      {
        clave: 'cafes',
        nombre: 'Cafés',
        productos: [
          {
            clave: 'capuchino',
            nombre: 'Capuchino',
            descripcion: 'Espresso de altura, leche vaporizada y una capa generosa de espuma.',
            foto: 'capuchino',
            tamanos: [
              { nombre: '12 oz', precio: 900 },
              { nombre: '16 oz', precio: 1200 },
            ],
            toppings: [{ clave: 'shot' }, { clave: 'almendras' }],
          },
          {
            clave: 'mocaccino',
            nombre: 'Mocaccino',
            foto: 'mocaccino',
            tamanos: [{ nombre: '12 oz', precio: 1000 }],
            toppings: [{ clave: 'crema', incluido: true }, { clave: 'shot' }],
          },
          {
            clave: 'cafe-helado',
            nombre: 'Café helado',
            foto: 'cafe-helado',
            tamanos: [{ nombre: '16 oz', precio: 1100 }],
            toppings: [{ clave: 'crema', incluido: true }],
          },
          {
            clave: 'chocolate-caliente',
            nombre: 'Chocolate caliente',
            foto: 'chocolate-caliente',
            tamanos: [{ nombre: 'Taza', precio: 900 }],
          },
        ],
      },
      {
        clave: 'frappes',
        nombre: 'Frappés',
        productos: [
          {
            clave: 'frappe-moca',
            nombre: 'Frappé moca',
            foto: 'frappe-moca',
            tamanos: [{ nombre: '16 oz', precio: 1300 }],
            toppings: [{ clave: 'crema', incluido: true }],
          },
        ],
      },
      {
        clave: 'postres',
        nombre: 'Postres',
        productos: [
          {
            clave: 'red-velvet',
            nombre: 'Red velvet',
            descripcion: 'Bizcocho húmedo de cacao con crema de queso y una fresa entera.',
            foto: 'red-velvet',
            tamanos: [{ nombre: 'Tajada', precio: 1200 }],
          },
          {
            clave: 'tiramisu-de-fresa',
            nombre: 'Tiramisú de fresa',
            foto: 'tiramisu-de-fresa',
            disponible: false,
            tamanos: [{ nombre: 'Vaso', precio: 1300 }],
          },
          {
            clave: 'alfajores',
            nombre: 'Alfajores de maicena',
            tamanos: [{ nombre: 'Par', precio: 600 }],
          },
        ],
      },
      {
        clave: 'sandwiches',
        nombre: 'Sándwiches',
        productos: [
          {
            clave: 'chapla-con-pollo',
            nombre: 'Chapla con pollo deshilachado',
            foto: 'chapla-con-pollo',
            tamanos: [{ nombre: 'Unidad', precio: 1200 }],
          },
        ],
      },
    ],
    existencias: [
      { producto: 'capuchino', cantidad: 100 },
      { topping: 'shot', cantidad: 100 },
    ],
  },
];
