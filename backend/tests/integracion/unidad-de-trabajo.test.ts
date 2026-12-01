import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import {
  clienteDe,
  UnidadDeTrabajoPrisma,
} from '../../src/compartido/infraestructura/unidad-de-trabajo.prisma';
import { ConsultaDeOfertaPrisma } from '../../src/modulos/catalogo/infraestructura/consulta-de-oferta.prisma';
import { ReservaDeExistenciasPrisma } from '../../src/modulos/inventario/infraestructura/reserva-de-existencias.prisma';
import {
  crearPoolAplicacion,
  crearPoolPropietario,
  eliminarNegocios,
} from '../ayuda/negocios-de-prueba';
import { negocioParaPedidos } from '../ayuda/pedidos-de-prueba';

test('revierte escrituras de pedidos e inventario y lee la oferta dentro de la transacción', async () => {
  const propietario = crearPoolPropietario();
  const aplicacion = crearPoolAplicacion();
  const negocio = await negocioParaPedidos(propietario);
  try {
    const unidad = new UnidadDeTrabajoPrisma(crearClientePrisma(aplicacion));
    const inventario = new ReservaDeExistenciasPrisma();
    const catalogo = new ConsultaDeOfertaPrisma();
    await expect(
      unidad.ejecutar(negocio.negocioId, async (tx) => {
        await clienteDe(tx).contadorDePedidos.create({
          data: { negocioId: negocio.negocioId, ultimo: 1 },
        });
        await clienteDe(tx).tamano.update({
          where: { id: negocio.lineaTorta.tamanoId },
          data: { precioCentimos: 1300 },
        });
        const oferta = await catalogo.leer(tx, [negocio.torta]);
        expect(oferta.get(negocio.torta)?.tamanos[0]?.precioCentimos).toBe(1300);
        await inventario.descontar(tx, [{ ...negocio.lineaTorta, indice: 0, toppingIds: [] }]);
        throw new Error('revertir');
      }),
    ).rejects.toThrow('revertir');
    expect(
      (
        await propietario.query('select cantidad from existencias where producto_id = $1', [
          negocio.torta,
        ])
      ).rows,
    ).toEqual([{ cantidad: 12 }]);
    expect(
      (
        await propietario.query('select ultimo from contadores_de_pedidos where negocio_id = $1', [
          negocio.negocioId,
        ])
      ).rowCount,
    ).toBe(0);
  } finally {
    await eliminarNegocios(propietario, [negocio.negocioId]);
    await Promise.all([propietario.end(), aplicacion.end()]);
  }
});
