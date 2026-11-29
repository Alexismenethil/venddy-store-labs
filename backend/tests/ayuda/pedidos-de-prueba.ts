import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { crearNegocio, enContexto, subdominioDePrueba } from './negocios-de-prueba';

export async function negocioParaPedidos(pool: Pool, nombre = 'pedidos-qr') {
  const subdominio = subdominioDePrueba(nombre);
  const negocioId = await crearNegocio(pool, { subdominio });
  const mesas = ['Mesa 4', 'Mesa 5'].map((nombre) => ({
    id: randomUUID(),
    nombre,
    token: randomBytes(32).toString('base64url'),
  }));
  const copa = randomUUID();
  const torta = randomUUID();
  const tamano = randomUUID();
  const tajada = randomUUID();
  const sabores = ['Fresa', 'Lúcuma', 'Vainilla'].map((nombre) => ({ id: randomUUID(), nombre }));
  const fudge = randomUUID();
  const galleta = randomUUID();
  const seccion = randomUUID();
  await enContexto(pool, negocioId, async (db) => {
    for (const mesa of mesas)
      await db.query(
        'insert into mesas (id, negocio_id, nombre, token_resumen) values ($1, $2, $3, $4)',
        [mesa.id, negocioId, mesa.nombre, createHash('sha256').update(mesa.token).digest('hex')],
      );
    await db.query("insert into secciones (id, negocio_id, nombre) values ($1, $2, 'Dulces')", [
      seccion,
      negocioId,
    ]);
    await db.query(
      "insert into productos (id, negocio_id, seccion_id, nombre) values ($1, $3, $4, 'Copa Oreo'), ($2, $3, $4, 'Torta de chocolate')",
      [copa, torta, negocioId, seccion],
    );
    await db.query(
      "insert into tamanos (id, negocio_id, producto_id, nombre, precio_centimos, sabores_maximos) values ($1, $5, $2, '2 sabores', 1300, 2), ($3, $5, $4, 'Tajada', 1200, 0)",
      [tamano, copa, tajada, torta, negocioId],
    );
    for (const sabor of sabores) {
      await db.query('insert into sabores (id, negocio_id, nombre) values ($1, $2, $3)', [
        sabor.id,
        negocioId,
        sabor.nombre,
      ]);
      await db.query('insert into productos_sabores values ($1, $2, $3)', [
        negocioId,
        copa,
        sabor.id,
      ]);
    }
    await db.query(
      "insert into toppings (id, negocio_id, nombre, precio_centimos) values ($1, $3, 'Fudge', 200), ($2, $3, 'Galleta', 200)",
      [fudge, galleta, negocioId],
    );
    await db.query(
      'insert into productos_toppings values ($1, $2, $3, false), ($1, $2, $4, true)',
      [negocioId, copa, fudge, galleta],
    );
    await db.query(
      'insert into existencias (negocio_id, producto_id, topping_id, cantidad) values ($1, $2, null, 12), ($1, null, $3, 10)',
      [negocioId, torta, fudge],
    );
  });
  const saborIds = sabores.map(({ id }) => id);
  const lineaCopa = {
    productoId: copa,
    tamanoId: tamano,
    cantidad: 2,
    saborIds: saborIds.slice(0, 2),
    toppingIds: [fudge],
    nota: '',
  };
  const lineaTorta = {
    productoId: torta,
    tamanoId: tajada,
    cantidad: 1,
    saborIds: [],
    toppingIds: [],
    nota: '',
  };
  const [mesa, segundaMesa] = mesas as [(typeof mesas)[number], (typeof mesas)[number]];
  return {
    negocioId,
    subdominio,
    mesa,
    segundaMesa,
    lineaCopa,
    lineaTorta,
    saborIds,
    fudge,
    torta,
    ruta: `/api/v1/negocios/${subdominio}`,
  };
}
