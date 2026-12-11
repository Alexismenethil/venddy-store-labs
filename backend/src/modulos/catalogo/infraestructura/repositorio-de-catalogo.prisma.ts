import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { clienteDe } from '../../../compartido/infraestructura/unidad-de-trabajo.prisma';
import {
  type CambioDeOpcion,
  type CambioDeProducto,
  type CambioDeSeccion,
  type Opcion,
  opcionEnUso,
  type PreferenciasEditables,
  productoConMovimientos,
  type RepositorioDeCatalogo,
  type TipoDeFoto,
} from '../aplicacion/administracion-del-catalogo';
import type { ConsultaDeExistencias } from '../aplicacion/existencias-del-catalogo';
import {
  type ProductoEditable,
  validarOrden,
  validarProducto,
} from '../dominio/administracion/edicion';
import {
  aparienciaDe,
  camposDeSabor,
  camposDeSeccion,
  camposDeTopping,
  leerCatalogoAdministrado,
  noEncontrado,
  stockPorArticulo,
} from './lectura-del-catalogo.prisma';
import { guardarProducto, presentarPorId, verificarSeccion } from './productos-del-catalogo.prisma';

export class RepositorioDeCatalogoPrisma implements RepositorioDeCatalogo {
  constructor(private readonly existencias: ConsultaDeExistencias) {}

  async protegerEscritura(tx: Transaccion, negocioId: string) {
    await clienteDe(tx)
      .$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`catalogo:${negocioId}`}, 0))`;
  }

  async consultar(tx: Transaccion, negocioId: string) {
    return leerCatalogoAdministrado(clienteDe(tx), negocioId, await this.existencias.activas(tx));
  }

  async crearSeccion(tx: Transaccion, negocioId: string, nombre: string) {
    const db = clienteDe(tx);
    const { _max } = await db.seccion.aggregate({ _max: { orden: true } });
    return db.seccion.create({
      data: { negocioId, nombre: nombre.trim(), orden: (_max.orden ?? -1) + 1 },
      select: camposDeSeccion,
    });
  }

  async cambiarSeccion(tx: Transaccion, id: string, datos: CambioDeSeccion) {
    const db = clienteDe(tx);
    await verificarSeccion(db, id);
    return db.seccion.update({
      where: { id },
      data: { ...datos, nombre: datos.nombre?.trim() },
      select: camposDeSeccion,
    });
  }

  async eliminarSeccion(tx: Transaccion, id: string) {
    const db = clienteDe(tx);
    await verificarSeccion(db, id);
    if (await db.producto.count({ where: { seccionId: id } }))
      throw new ErrorDeDominio(
        'conflicto',
        'seccion-con-productos',
        'Mueve o elimina los productos antes de eliminar la sección.',
      );
    await db.seccion.delete({ where: { id } });
  }

  async ordenarSecciones(tx: Transaccion, ids: string[]) {
    const db = clienteDe(tx);
    const actuales = (await db.seccion.findMany({ select: { id: true } })).map(({ id }) => id);
    validarOrden(ids, actuales);
    for (const [orden, id] of ids.entries())
      await db.seccion.update({ where: { id }, data: { orden } });
  }

  async ordenarProductos(tx: Transaccion, id: string, ids: string[]) {
    const db = clienteDe(tx);
    await verificarSeccion(db, id);
    const actuales = (
      await db.producto.findMany({ where: { seccionId: id }, select: { id: true } })
    ).map(({ id }) => id);
    validarOrden(ids, actuales);
    for (const [orden, id] of ids.entries())
      await db.producto.update({ where: { id }, data: { orden } });
  }

  async crearProducto(tx: Transaccion, negocioId: string, datos: ProductoEditable) {
    validarProducto(datos);
    const db = clienteDe(tx);
    const id = await guardarProducto(db, negocioId, datos);
    return presentarPorId(db, id, await this.existencias.activas(tx));
  }

  async editarProducto(tx: Transaccion, id: string, datos: ProductoEditable, version: number) {
    const db = clienteDe(tx);
    const anterior = await db.producto.findUnique({
      where: { id },
      select: { negocioId: true, version: true },
    });
    if (!anterior) throw noEncontrado('producto');
    if (anterior.version !== version)
      throw new ErrorDeDominio(
        'conflicto',
        'producto-cambiado',
        'El producto cambió en otra pantalla. Recarga sus datos.',
      );
    validarProducto(datos);
    await guardarProducto(db, anterior.negocioId, datos, { id, version });
    return presentarPorId(db, id, await this.existencias.activas(tx));
  }

  async cambiarProducto(tx: Transaccion, id: string, datos: CambioDeProducto) {
    const db = clienteDe(tx);
    const { count } = await db.producto.updateMany({ where: { id }, data: datos });
    if (count !== 1) throw noEncontrado('producto');
    return presentarPorId(db, id, await this.existencias.activas(tx));
  }

  async eliminarProducto(tx: Transaccion, id: string) {
    if (await this.existencias.tieneHistorial(tx, 'producto', id)) throw productoConMovimientos();
    const { count } = await clienteDe(tx).producto.deleteMany({ where: { id } });
    if (count !== 1) throw noEncontrado('producto');
  }

  async crearOpcion(
    tx: Transaccion,
    negocioId: string,
    tipo: Opcion,
    { nombre, disponible, precioCentimos }: CambioDeOpcion & { nombre: string },
  ) {
    const db = clienteDe(tx);
    const data = { negocioId, nombre: nombre.trim(), disponible };
    if (tipo === 'sabor') {
      const { _max } = await db.sabor.aggregate({ _max: { orden: true } });
      return db.sabor.create({
        data: { ...data, orden: (_max.orden ?? -1) + 1 },
        select: camposDeSabor,
      });
    }
    const { _max } = await db.topping.aggregate({ _max: { orden: true } });
    const topping = await db.topping.create({
      data: { ...data, orden: (_max.orden ?? -1) + 1, precioCentimos: precioCentimos ?? 0 },
      select: camposDeTopping,
    });
    return { ...topping, stock: null };
  }

  async cambiarOpcion(
    tx: Transaccion,
    tipo: Opcion,
    id: string,
    { nombre, disponible, precioCentimos }: CambioDeOpcion,
  ) {
    const db = clienteDe(tx);
    const data = { nombre: nombre?.trim(), disponible };
    if (tipo === 'sabor') {
      if (!(await db.sabor.findUnique({ where: { id }, select: { id: true } })))
        throw noEncontrado('opcion');
      return db.sabor.update({ where: { id }, data, select: camposDeSabor });
    }
    if (!(await db.topping.findUnique({ where: { id }, select: { id: true } })))
      throw noEncontrado('opcion');
    const topping = await db.topping.update({
      where: { id },
      data: { ...data, precioCentimos },
      select: camposDeTopping,
    });
    return {
      ...topping,
      stock: stockPorArticulo(await this.existencias.activas(tx), 'toppingId').get(id) ?? null,
    };
  }

  async eliminarOpcion(tx: Transaccion, tipo: Opcion, id: string) {
    const db = clienteDe(tx);
    if (tipo === 'sabor') {
      if (await db.productoSabor.count({ where: { saborId: id } })) throw opcionEnUso();
      const { count } = await db.sabor.deleteMany({ where: { id } });
      if (count !== 1) throw noEncontrado('opcion');
      return;
    }
    if (
      (await db.productoTopping.count({ where: { toppingId: id } })) ||
      (await this.existencias.tieneHistorial(tx, 'topping', id))
    )
      throw opcionEnUso();
    const { count } = await db.topping.deleteMany({ where: { id } });
    if (count !== 1) throw noEncontrado('opcion');
  }

  async guardarTema(
    tx: Transaccion,
    negocioId: string,
    { colores, paleta, tipografia, formaDeFoto, estiloDeFondo }: PreferenciasEditables,
  ) {
    const db = clienteDe(tx);
    const actual = await db.temaDeCarta.findUnique({ where: { negocioId } });
    const estilo = estiloDeFondo === undefined ? actual?.estiloDeFondo : estiloDeFondo;
    if (estilo === 'foto' && !actual?.fotoDeFondo)
      throw new ErrorDeDominio(
        'regla-incumplida',
        'foto-de-fondo-requerida',
        'Sube una foto antes de elegir ese estilo de fondo.',
      );
    const campos = {
      paleta,
      tipografia,
      formaDeFoto,
      estiloDeFondo,
      colorFondo: colores === null ? null : (colores?.fondo?.toUpperCase() ?? colores?.fondo),
      colorMarca: colores === null ? null : (colores?.marca?.toUpperCase() ?? colores?.marca),
      colorAcento: colores === null ? null : (colores?.acento?.toUpperCase() ?? colores?.acento),
    };
    await db.temaDeCarta.upsert({
      where: { negocioId },
      create: { negocioId, ...campos },
      update: campos,
    });
    return aparienciaDe(db, negocioId);
  }

  async guardarPortada(tx: Transaccion, negocioId: string, productoId: string | null) {
    const db = clienteDe(tx);
    if (productoId !== null) {
      const producto = await db.producto.findUnique({
        where: { id: productoId },
        select: { foto: true },
      });
      if (!producto) throw noEncontrado('producto');
      if (!producto.foto)
        throw new ErrorDeDominio(
          'regla-incumplida',
          'portada-sin-foto',
          'Elige un plato con foto para la portada.',
        );
    }
    await db.temaDeCarta.upsert({
      where: { negocioId },
      create: { negocioId, platoDePortada: productoId },
      update: { platoDePortada: productoId },
    });
    return aparienciaDe(db, negocioId);
  }

  async guardarFoto(
    tx: Transaccion,
    negocioId: string,
    tipo: TipoDeFoto,
    id: string,
    foto: string | null,
  ) {
    const db = clienteDe(tx);
    if (tipo === 'fondo') {
      const actual = await db.temaDeCarta.findUnique({
        where: { negocioId },
        select: { estiloDeFondo: true },
      });
      await db.temaDeCarta.upsert({
        where: { negocioId },
        create: { negocioId, fotoDeFondo: foto },
        update: {
          fotoDeFondo: foto,
          estiloDeFondo: foto === null && actual?.estiloDeFondo === 'foto' ? 'liso' : undefined,
        },
      });
      return;
    }
    const cambio =
      tipo === 'producto'
        ? await db.producto.updateMany({ where: { id }, data: { foto } })
        : await db.sabor.updateMany({ where: { id }, data: { foto } });
    if (cambio.count !== 1) throw noEncontrado(tipo === 'producto' ? 'producto' : 'opcion');
  }
}
