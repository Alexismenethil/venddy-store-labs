import { randomUUID } from 'node:crypto';
import type { DependenciasDeApp } from '../../src/app';
import { entornoDeCocina } from './cocina-de-prueba';

export function entornoDeCaja(cambios: Partial<DependenciasDeApp> = {}) {
  const cocina = entornoDeCocina({
    configuracion: {
      origenWeb: 'http://localhost:3000',
      limitePorMinuto: 5_000,
      proxiesConfiables: 0,
      cartaTtlMs: 20_000,
      secretoDeSeguimiento: 'secreto-ficticio-para-pruebas-solamente',
      pedidosPorMinutoPorMesa: 100,
    },
    ...cambios,
  });
  return {
    async crear() {
      const local = await cocina.crear();
      const luis = await local.token(local.luis);
      const ana = await local.token();
      const maria = await local.token(local.maria);
      const jorge = await local.token(local.jorge);
      async function pedidoTortas(cantidad = 2, token = local.mesa.token) {
        const res = await local
          .autorizar('post', '/pedidos', token)
          .set('Idempotency-Key', randomUUID())
          .send({
            cliente: { nombre: 'Valeria' },
            consumo: 'mesa',
            lineas: [{ ...local.lineaTorta, cantidad }],
          });
        expect(res.status).toBe(201);
        return res.body as {
          id: string;
          numero: number;
          totalCentimos: number;
          seguimiento: string;
        };
      }
      function abrir(fondoCentimos = 10000, token = luis) {
        return local.autorizar('post', '/caja/turno', token).send({ fondoCentimos });
      }
      function cerrar(contadoCentimos: number, observacion?: string, token = luis) {
        return local
          .autorizar('post', '/caja/turno/cierre', token)
          .send({ contadoCentimos, observacion });
      }
      function turno(token = luis) {
        return local.autorizar('get', '/caja/turno', token);
      }
      function cobrar(
        pedidoIds: string[],
        totalCentimos: number,
        pagos: { medio: string; montoCentimos: number; recibidoCentimos?: number }[] = totalCentimos
          ? [{ medio: 'efectivo', montoCentimos: totalCentimos, recibidoCentimos: totalCentimos }]
          : [],
        clave = randomUUID(),
      ) {
        return local
          .autorizar('post', '/caja/cobros', luis)
          .set('Idempotency-Key', clave)
          .send({ pedidoIds, totalCentimos, pagos });
      }
      function mover(montoCentimos: number, tipo = 'retiro') {
        return local
          .autorizar('post', '/caja/turno/movimientos', luis)
          .send({ montoCentimos, tipo, concepto: 'Compra de hielo' });
      }
      function anular(id: string, token = luis) {
        return local
          .autorizar('post', `/pedidos/${id}/anulacion`, token)
          .send({ motivo: 'El cliente se retiró' });
      }
      function retirar(id: string, cantidad: number, indice = 0) {
        return local
          .autorizar('put', `/pedidos/${id}/lineas/${indice}/cantidad`, luis)
          .send({ cantidad, motivo: 'El cliente pidió solo una' });
      }
      async function stock(productoId = local.torta) {
        const { rows } = await local.propietario.query<{ cantidad: number }>(
          'select cantidad from existencias where producto_id = $1',
          [productoId],
        );
        return rows[0]?.cantidad;
      }
      async function cobrarFresco(cantidad = 1) {
        const p = await pedidoTortas(cantidad);
        const res = await cobrar([p.id], p.totalCentimos);
        expect(res.status).toBe(201);
        return res.body;
      }
      return {
        ...local,
        tokens: { luis, ana, maria, jorge },
        abrir,
        cerrar,
        turno,
        cobrar,
        mover,
        anular,
        retirar,
        stock,
        pedidoTortas,
        cobrarFresco,
      };
    },
  };
}
