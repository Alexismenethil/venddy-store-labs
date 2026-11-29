import type { Pool, PoolClient } from 'pg';
import { enContexto } from './negocios-de-prueba';

export interface ProductoDePrueba {
  nombre: string;
  descripcion?: string;
  foto?: string;
  visible?: boolean;
  disponible?: boolean;
  tamanos?: {
    nombre: string;
    precioCentimos: number;
    saboresMaximos?: number;
    disponible?: boolean;
  }[];
  sabores?: string[];
  toppings?: { nombre: string; precioCentimos: number; incluido?: boolean }[];
}

export interface SeccionDePrueba {
  nombre: string;
  visible?: boolean;
  productos: ProductoDePrueba[];
}

export async function sembrarCatalogo(
  pool: Pool,
  negocioId: string,
  secciones: SeccionDePrueba[],
): Promise<void> {
  await enContexto(pool, negocioId, async (cliente) => {
    for (const [ordenDeSeccion, seccion] of secciones.entries()) {
      const seccionId = await insertar(
        cliente,
        'insert into secciones (negocio_id, nombre, orden, visible) values ($1, $2, $3, $4) returning id',
        [negocioId, seccion.nombre, ordenDeSeccion, seccion.visible ?? true],
      );
      for (const [orden, producto] of seccion.productos.entries()) {
        await sembrarProducto(cliente, negocioId, seccionId, orden, producto);
      }
    }
  });
}

export async function guardarTema(
  pool: Pool,
  negocioId: string,
  tema: { paleta: string; tipografia: string; formaDeFoto: string; colorMarca?: string },
): Promise<void> {
  await enContexto(pool, negocioId, (cliente) =>
    cliente.query(
      `insert into temas_de_carta (negocio_id, paleta, tipografia, forma_de_foto, color_marca)
       values ($1, $2, $3, $4, $5)`,
      [negocioId, tema.paleta, tema.tipografia, tema.formaDeFoto, tema.colorMarca ?? null],
    ),
  );
}

async function sembrarProducto(
  cliente: PoolClient,
  negocioId: string,
  seccionId: string,
  orden: number,
  producto: ProductoDePrueba,
): Promise<void> {
  const productoId = await insertar(
    cliente,
    `insert into productos (negocio_id, seccion_id, nombre, descripcion, foto, orden, visible, disponible)
     values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
    [
      negocioId,
      seccionId,
      producto.nombre,
      producto.descripcion ?? null,
      producto.foto ?? null,
      orden,
      producto.visible ?? true,
      producto.disponible ?? true,
    ],
  );
  const tamanos = producto.tamanos ?? [{ nombre: 'Único', precioCentimos: 1000 }];
  for (const [ordenDeTamano, tamano] of tamanos.entries()) {
    await cliente.query(
      `insert into tamanos (negocio_id, producto_id, nombre, precio_centimos, sabores_maximos, orden, disponible)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        negocioId,
        productoId,
        tamano.nombre,
        tamano.precioCentimos,
        tamano.saboresMaximos ?? 0,
        ordenDeTamano,
        tamano.disponible ?? true,
      ],
    );
  }
  for (const [ordenDeSabor, nombre] of (producto.sabores ?? []).entries()) {
    const saborId = await insertar(
      cliente,
      'insert into sabores (negocio_id, nombre, orden) values ($1, $2, $3) returning id',
      [negocioId, nombre, ordenDeSabor],
    );
    await cliente.query(
      'insert into productos_sabores (negocio_id, producto_id, sabor_id) values ($1, $2, $3)',
      [negocioId, productoId, saborId],
    );
  }
  for (const [ordenDeTopping, topping] of (producto.toppings ?? []).entries()) {
    const toppingId = await insertar(
      cliente,
      'insert into toppings (negocio_id, nombre, precio_centimos, orden) values ($1, $2, $3, $4) returning id',
      [negocioId, topping.nombre, topping.precioCentimos, ordenDeTopping],
    );
    await cliente.query(
      'insert into productos_toppings (negocio_id, producto_id, topping_id, incluido) values ($1, $2, $3, $4)',
      [negocioId, productoId, toppingId, topping.incluido ?? false],
    );
  }
}

async function insertar(cliente: PoolClient, sql: string, valores: unknown[]): Promise<string> {
  const { rows } = await cliente.query<{ id: string }>(sql, valores);
  return rows[0]?.id ?? '';
}
