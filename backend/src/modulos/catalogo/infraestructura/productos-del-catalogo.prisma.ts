import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { TransaccionDeNegocio } from '../../../compartido/infraestructura/contexto-de-negocio';
import type { ResumenDeExistencia } from '../aplicacion/existencias-del-catalogo';
import { type ProductoEditable, tamanosNoValidos } from '../dominio/administracion/edicion';
import {
  camposDeProducto,
  noEncontrado,
  presentarProducto,
  stockPorArticulo,
} from './lectura-del-catalogo.prisma';

export async function verificarSeccion(db: TransaccionDeNegocio, id: string) {
  if (!(await db.seccion.findUnique({ where: { id }, select: { id: true } })))
    throw noEncontrado('seccion');
}

export async function presentarPorId(
  db: TransaccionDeNegocio,
  id: string,
  existencias: ResumenDeExistencia[],
) {
  const producto = await db.producto.findUnique({ where: { id }, select: camposDeProducto });
  if (!producto) throw noEncontrado('producto');
  return presentarProducto(producto, stockPorArticulo(existencias, 'productoId').get(id) ?? null);
}

export async function guardarProducto(
  db: TransaccionDeNegocio,
  negocioId: string,
  datos: ProductoEditable,
  edicion?: { id: string; version: number },
) {
  const { seccionId, tamanos, descripcion, nombre, saborIds = [], toppings = [] } = datos;
  const sabores = saborIds.map((id) => id.toLowerCase());
  const extras = toppings.map((t) => ({ ...t, id: t.id.toLowerCase() }));
  const seccion = seccionId.toLowerCase();
  const anterior =
    edicion &&
    (await db.producto.findUnique({
      where: { id: edicion.id },
      select: { seccionId: true, version: true },
    }));
  if (edicion && !anterior) throw noEncontrado('producto');
  if (edicion && anterior && anterior.version !== edicion.version)
    throw new ErrorDeDominio(
      'conflicto',
      'producto-cambiado',
      'El producto cambió en otra pantalla. Recarga sus datos.',
    );
  await verificarSeccion(db, seccion);
  if (
    sabores.length !== (await db.sabor.count({ where: { id: { in: sabores } } })) ||
    extras.length !==
      (await db.topping.count({ where: { id: { in: extras.map(({ id }) => id) } } }))
  )
    throw noEncontrado('opcion');

  const campos = {
    seccionId: seccion,
    nombre: nombre.trim(),
    descripcion: descripcion?.trim() || null,
  };
  const orden =
    anterior && anterior.seccionId === seccion
      ? undefined
      : ((await db.producto.aggregate({ where: { seccionId: seccion }, _max: { orden: true } }))
          ._max.orden ?? -1) + 1;
  let id: string;
  if (edicion) {
    const cambio = await db.producto.updateMany({
      where: { id: edicion.id, version: edicion.version },
      data: { ...campos, orden, version: { increment: 1 } },
    });
    if (cambio.count !== 1)
      throw new ErrorDeDominio(
        'conflicto',
        'producto-cambiado',
        'El producto cambió en otra pantalla. Recarga sus datos.',
      );
    id = edicion.id;
    await db.productoSabor.deleteMany({ where: { productoId: id } });
    await db.productoTopping.deleteMany({ where: { productoId: id } });
  } else {
    ({ id } = await db.producto.create({
      data: { ...campos, negocioId, orden },
      select: { id: true },
    }));
  }
  const idsVigentes = tamanos.flatMap((t) => (t.id ? [t.id.toLowerCase()] : []));
  await db.tamano.deleteMany({ where: { productoId: id, id: { notIn: idsVigentes } } });
  for (const [orden, { id: tamanoId, ...tamano }] of tamanos.entries()) {
    const data = { ...tamano, nombre: tamano.nombre.trim(), orden };
    if (tamanoId) {
      const { count } = await db.tamano.updateMany({
        where: { id: tamanoId.toLowerCase(), productoId: id },
        data,
      });
      if (count !== 1) tamanosNoValidos();
    } else {
      await db.tamano.create({ data: { ...data, negocioId, productoId: id } });
    }
  }
  await db.productoSabor.createMany({
    data: sabores.map((saborId) => ({ negocioId, productoId: id, saborId })),
  });
  await db.productoTopping.createMany({
    data: extras.map(({ id: toppingId, incluido }) => ({
      negocioId,
      productoId: id,
      toppingId,
      incluido,
    })),
  });
  return id;
}
