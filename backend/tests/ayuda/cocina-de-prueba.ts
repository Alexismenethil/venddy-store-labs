import { randomUUID } from 'node:crypto';
import type { DependenciasDeApp } from '../../src/app';
import { entornoDePersonal } from './personal-de-prueba';

export function entornoDeCocina(cambios: Partial<DependenciasDeApp> = {}) {
  const personal = entornoDePersonal({
    configuracion: {
      origenWeb: 'http://localhost:3000',
      limitePorMinuto: 1_000,
      proxiesConfiables: 0,
      cartaTtlMs: 20_000,
      secretoDeSeguimiento: 'secreto-ficticio-para-pruebas-solamente',
      pedidosPorMinutoPorMesa: 100,
    },
    ...cambios,
  });

  async function crear() {
    const negocio = await personal.crear();
    const maria = await negocio.crearPersona('María', 'preparacion');
    const jorge = await negocio.crearPersona('Jorge', 'preparacion');
    const cocina = randomUUID();
    const barra = randomUUID();
    const bebidas = randomUUID();
    const { propietario: db, negocioId } = negocio;
    const { rows } = await db.query<{ seccion_id: string }>(
      'select seccion_id from productos where id = $1',
      [negocio.lineaCopa.productoId],
    );
    const dulces = rows[0]?.seccion_id ?? '';
    await db.query(
      "insert into estaciones (id, negocio_id, nombre, orden) values ($1, $3, 'Cocina', 0), ($2, $3, 'Barra', 1)",
      [cocina, barra, negocioId],
    );
    await db.query("insert into secciones (id, negocio_id, nombre) values ($1, $2, 'Bebidas')", [
      bebidas,
      negocioId,
    ]);
    await db.query('update productos set seccion_id = $2 where id = $1', [negocio.torta, bebidas]);
    await db.query('insert into secciones_en_estacion values ($1,$2,$3), ($1,$4,$5)', [
      negocioId,
      dulces,
      cocina,
      bebidas,
      barra,
    ]);
    await db.query('insert into personal_en_estacion values ($1,$2,$3), ($1,$4,$5)', [
      negocioId,
      cocina,
      maria,
      barra,
      jorge,
    ]);

    async function pedido(varias = true) {
      const lineas = varias
        ? [{ ...negocio.lineaCopa, toppingIds: [] }, negocio.lineaTorta]
        : [{ ...negocio.lineaCopa, toppingIds: [] }];
      const res = await negocio
        .autorizar('post', '/pedidos', negocio.mesa.token)
        .set('Idempotency-Key', randomUUID())
        .send({ cliente: { nombre: 'Valeria' }, consumo: 'mesa', lineas });
      expect(res.status).toBe(201);
      const id = res.body.id as string;
      const { rows } = await db.query<{ id: string; estacion_id: string }>(
        'select id, estacion_id from comandas where pedido_id = $1',
        [id],
      );
      return {
        id,
        seguimiento: res.body.seguimiento as string,
        cocina: rows.find((c) => c.estacion_id === cocina)?.id,
        barra: rows.find((c) => c.estacion_id === barra)?.id,
      };
    }

    async function estado(id: string) {
      const { rows } = await db.query<{ estado: string }>(
        'select estado from pedidos where id = $1',
        [id],
      );
      return rows[0]?.estado;
    }
    return { ...negocio, maria, jorge, cocina, barra, bebidas, dulces, pedido, estado };
  }

  return { crear, otroNegocio: personal.crear };
}
