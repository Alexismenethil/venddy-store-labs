import { createHash } from 'node:crypto';
import { Pool } from 'pg';
import { type ClientePrisma, crearClientePrisma } from '../src/compartido/infraestructura/prisma';
import type { Prisma } from '../src/generated/prisma/client';
import { NEGOCIOS_DE_DEMOSTRACION, type NegocioDeDemostracion } from './datos-de-demostracion';
import { sembrarEstaciones } from './estaciones-de-demostracion';
import { sembrarHistorial } from './historial-de-demostracion';
import { MESAS_DE_DEMOSTRACION } from './mesas-de-demostracion';
import { sembrarPersonal } from './personal-de-demostracion';

export const SUBDOMINIOS_DE_DEMOSTRACION = NEGOCIOS_DE_DEMOSTRACION.map(
  ({ subdominio }) => subdominio,
);
const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]', 'db']);

export function idFijo(clave: string): string {
  const hex = createHash('sha256').update(`venddy-semilla:${clave}`).digest('hex');
  const variante = ((Number.parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `${variante}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

export async function sembrar(prisma: ClientePrisma): Promise<void> {
  await prisma.$transaction(
    async (transaccion) => {
      const existentes = await transaccion.negocio.findMany({
        where: { subdominio: { in: SUBDOMINIOS_DE_DEMOSTRACION } },
        select: { id: true, subdominio: true },
      });
      for (const { id, subdominio } of existentes) {
        if (id !== idFijo(`negocio:${subdominio}`)) {
          throw new Error(
            `El subdominio ${subdominio} ya pertenece a otro negocio; la semilla no lo modifica.`,
          );
        }
      }
      for (const negocio of NEGOCIOS_DE_DEMOSTRACION) await sembrarNegocio(transaccion, negocio);
    },
    { timeout: 30_000 },
  );
}

export async function sembrarNegocio(
  transaccion: Prisma.TransactionClient,
  negocio: NegocioDeDemostracion,
): Promise<void> {
  const negocioId = idFijo(`negocio:${negocio.subdominio}`);
  const id = (clave: string) => idFijo(`${negocio.subdominio}:${clave}`);
  const datos = {
    subdominio: negocio.subdominio,
    nombre: negocio.nombre,
    tipo: negocio.tipo,
    estado: 'activo' as const,
  };

  await transaccion.negocio.upsert({
    where: { id: negocioId },
    create: { id: negocioId, ...datos },
    update: datos,
  });
  await transaccion.$executeRaw`SELECT set_config('app.negocio_id', ${negocioId}, true)`;
  await transaccion.seccion.deleteMany({ where: { negocioId } });
  await transaccion.sabor.deleteMany({ where: { negocioId } });
  await transaccion.topping.deleteMany({ where: { negocioId } });
  await transaccion.temaDeCarta.deleteMany({ where: { negocioId } });

  const { colores, ...tema } = negocio.tema;
  await transaccion.temaDeCarta.create({
    data: {
      negocioId,
      ...tema,
      colorFondo: colores?.fondo,
      colorMarca: colores?.marca,
      colorAcento: colores?.acento,
    },
  });
  await transaccion.sabor.createMany({
    data: negocio.sabores.map(({ clave, nombre }, orden) => ({
      id: id(`sabor:${clave}`),
      negocioId,
      nombre,
      orden,
    })),
  });
  await transaccion.topping.createMany({
    data: negocio.toppings.map(({ clave, nombre, precio }, orden) => ({
      id: id(`topping:${clave}`),
      negocioId,
      nombre,
      precioCentimos: precio,
      orden,
    })),
  });
  await transaccion.seccion.createMany({
    data: negocio.secciones.map(({ clave, nombre }, orden) => ({
      id: id(`seccion:${clave}`),
      negocioId,
      nombre,
      orden,
    })),
  });

  const productos = negocio.secciones.flatMap((seccion) =>
    seccion.productos.map((producto, orden) => ({ seccion: seccion.clave, producto, orden })),
  );
  const productoId = (clave: string) => id(`producto:${clave}`);
  await transaccion.producto.createMany({
    data: productos.map(({ seccion, producto, orden }) => ({
      id: productoId(producto.clave),
      negocioId,
      seccionId: id(`seccion:${seccion}`),
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? null,
      foto: producto.foto ? `/demo/productos/${producto.foto}.webp` : null,
      orden,
      disponible: producto.disponible ?? true,
    })),
  });
  await transaccion.tamano.createMany({
    data: productos.flatMap(({ producto }) =>
      producto.tamanos.map((tamano, orden) => ({
        id: id(`tamano:${producto.clave}:${orden}`),
        negocioId,
        productoId: productoId(producto.clave),
        nombre: tamano.nombre,
        precioCentimos: tamano.precio,
        saboresMaximos: tamano.sabores ?? 0,
        orden,
      })),
    ),
  });
  await transaccion.productoSabor.createMany({
    data: productos.flatMap(({ producto }) =>
      (producto.sabores ?? []).map((sabor) => ({
        negocioId,
        productoId: productoId(producto.clave),
        saborId: id(`sabor:${sabor}`),
      })),
    ),
  });
  await transaccion.productoTopping.createMany({
    data: productos.flatMap(({ producto }) =>
      (producto.toppings ?? []).map(({ clave, incluido }) => ({
        negocioId,
        productoId: productoId(producto.clave),
        toppingId: id(`topping:${clave}`),
        incluido: incluido ?? false,
      })),
    ),
  });

  await sembrarPersonal(transaccion, negocioId, id);
  await sembrarEstaciones(transaccion, negocioId, negocio, id);
  await transaccion.mesa.createMany({
    data: (MESAS_DE_DEMOSTRACION[negocio.subdominio] ?? []).map(({ numero, token }) => ({
      id: id(`mesa:${numero}`),
      negocioId,
      nombre: `Mesa ${numero}`,
      tokenResumen: createHash('sha256').update(token).digest('hex'),
    })),
    skipDuplicates: true,
  });

  await transaccion.existencia.createMany({
    data: negocio.existencias.map(({ producto, topping, cantidad }) => ({
      negocioId,
      productoId: producto ? productoId(producto) : null,
      toppingId: topping ? id(`topping:${topping}`) : null,
      cantidad,
    })),
    skipDuplicates: true,
  });
}

async function principal(): Promise<void> {
  const url = process.env.DATABASE_URL_PROPIETARIO;
  if (!url) throw new Error('Falta DATABASE_URL_PROPIETARIO para sembrar la base.');
  if (!HOSTS_LOCALES.has(new URL(url).hostname) && process.env.SEMILLA_DE_DEMOSTRACION !== 'si') {
    throw new Error(
      'La semilla solo escribe en una base local o en una de demostración (SEMILLA_DE_DEMOSTRACION=si).',
    );
  }
  const pool = new Pool({ connectionString: url, max: 2 });
  const prisma = crearClientePrisma(pool);
  try {
    await sembrar(prisma);
    console.info(`Semilla aplicada: ${SUBDOMINIOS_DE_DEMOSTRACION.join(', ')}.`);
    const conHistorial = await sembrarHistorial(prisma);
    if (conHistorial.length > 0)
      console.info(`Historial de ventas ficticio agregado: ${conHistorial.join(', ')}.`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

if (require.main === module) {
  principal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
