import type { Prisma } from '../../src/generated/prisma/client';

export interface OpcionesDeHistorial {
  negocioId: string;
  dias: number;
  pedidosPorDia: number;
  mesas: { id: string; nombre: string }[];
  cajero: { id: string; nombre: string };
}

const AZAR = (clave: string) => `abs(hashtextextended(${clave}, 2026))`;

const TABLAS = `
CREATE TEMP TABLE ensayo_oferta (
  n int, producto_id uuid, producto text, foto text, tamano_id uuid, tamano text,
  precio bigint, estacion_id uuid, toppings jsonb, existencia_id uuid
) ON COMMIT DROP;
CREATE TEMP TABLE ensayo_pedido (
  numero int, dia int, recibido timestamptz, mesa_id uuid, mesa text, lineas int,
  id uuid, cobro_id uuid, turno_id uuid, reserva_id uuid, controlado boolean DEFAULT false,
  total bigint DEFAULT 0
) ON COMMIT DROP;
CREATE TEMP TABLE ensayo_linea (
  pedido_id uuid, indice int, oferta int, cantidad int
) ON COMMIT DROP;
CREATE TEMP TABLE ensayo_turno (dia int, id uuid, abierto timestamptz, total bigint) ON COMMIT DROP`;

const OFERTA = `
  p.id, p.nombre, p.foto, t.id, t.nombre, t.precio_centimos,
  coalesce(se.estacion_id, (SELECT e.id FROM estaciones e WHERE e.negocio_id = p.negocio_id AND e.orden = 0)),
  coalesce((SELECT jsonb_agg(jsonb_build_object('id', tp.id, 'nombre', tp.nombre, 'incluido', true,
      'precioCentimos', 0) ORDER BY tp.orden)
    FROM productos_toppings pt JOIN toppings tp ON tp.negocio_id = pt.negocio_id AND tp.id = pt.topping_id
    WHERE pt.negocio_id = p.negocio_id AND pt.producto_id = p.id AND pt.incluido), '[]'::jsonb)`;

const ORIGEN = `
FROM productos p
JOIN tamanos t ON t.negocio_id = p.negocio_id AND t.producto_id = p.id
LEFT JOIN secciones_en_estacion se ON se.negocio_id = p.negocio_id AND se.seccion_id = p.seccion_id`;

const OFERTAS = `
INSERT INTO ensayo_oferta
SELECT row_number() OVER (ORDER BY p.orden, p.id, t.orden), ${OFERTA} ${ORIGEN}
WHERE p.negocio_id = $1::uuid AND t.sabores_maximos = 0 AND t.precio_centimos > 0
  AND NOT EXISTS (SELECT 1 FROM existencias e WHERE e.negocio_id = p.negocio_id AND e.producto_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM productos_toppings pt JOIN existencias e
    ON e.negocio_id = pt.negocio_id AND e.topping_id = pt.topping_id
    WHERE pt.negocio_id = p.negocio_id AND pt.producto_id = p.id)`;

const CONTROLADA = `
INSERT INTO ensayo_oferta
SELECT 0, ${OFERTA}, x.id ${ORIGEN}
JOIN existencias x ON x.negocio_id = p.negocio_id AND x.producto_id = p.id AND x.activa
WHERE p.negocio_id = $1::uuid AND t.sabores_maximos = 0 AND t.precio_centimos > 0
ORDER BY t.orden LIMIT 1`;

const PEDIDOS = `
INSERT INTO ensayo_pedido (numero, dia, recibido, mesa_id, mesa, lineas, id, cobro_id, reserva_id)
SELECT row_number() OVER (ORDER BY recibido, clave), dia, recibido, ($3::uuid[])[indice], ($4::text[])[indice],
  lineas, uuidv7(recibido - clock_timestamp()), uuidv7(recibido + interval '40 minutes' - clock_timestamp()),
  uuidv7(recibido - clock_timestamp())
FROM (
  SELECT d AS dia, d * 10000 + k AS clave,
    date_trunc('day', now()) - make_interval(days => d) + interval '9 hours'
      + (${AZAR("'t:' || d || ':' || k")} % 43200)::int * interval '1 second' AS recibido,
    (1 + ${AZAR("'m:' || d || ':' || k")} % cardinality($3::uuid[]))::int AS indice,
    (1 + ${AZAR("'l:' || d || ':' || k")} % 3)::int AS lineas
  FROM generate_series(1, $1::int) AS d, generate_series(1, $2::int) AS k
) AS plan`;

const LINEAS = `
INSERT INTO ensayo_linea
SELECT p.id, i, 1 + ${AZAR("'o:' || p.numero || ':' || i")} % (SELECT count(*) FROM ensayo_oferta WHERE n > 0),
  1 + ${AZAR("'c:' || p.numero || ':' || i")} % 2
FROM ensayo_pedido p, generate_series(0, p.lineas - 1) AS i`;

const CON_STOCK = [
  `UPDATE ensayo_pedido SET controlado = numero % 4 = 0
   WHERE EXISTS (SELECT 1 FROM ensayo_oferta WHERE n = 0)`,
  `INSERT INTO ensayo_linea SELECT id, lineas, 0, 1 FROM ensayo_pedido WHERE controlado`,
];

const TOTALES = `
UPDATE ensayo_pedido p SET total = t.total
FROM (SELECT l.pedido_id, sum(o.precio * l.cantidad) AS total
  FROM ensayo_linea l JOIN ensayo_oferta o ON o.n = l.oferta GROUP BY l.pedido_id) t
WHERE t.pedido_id = p.id`;

const TURNOS = `
INSERT INTO ensayo_turno
SELECT dia, uuidv7(abierto - clock_timestamp()), abierto, total
FROM (SELECT dia, date_trunc('day', now()) - make_interval(days => dia) + interval '8 hours' AS abierto,
  sum(total) AS total FROM ensayo_pedido GROUP BY dia) AS dias`;

const ESCRITURAS = [
  `UPDATE ensayo_pedido p SET turno_id = t.id FROM ensayo_turno t WHERE t.dia = p.dia`,
  `INSERT INTO turnos_de_caja (id, negocio_id, apertura_por_id, abierto_en, fondo_centimos, cierre_por_id,
     cerrado_en, esperado_centimos, contado_centimos, diferencia_centimos, observacion, totales_por_medio)
   SELECT id, $1::uuid, $2::uuid, abierto, 0, $2::uuid, abierto + interval '15 hours', total, total, 0, '',
     jsonb_build_object('plin', 0, 'yape', 0, 'tarjeta', 0, 'efectivo', total, 'transferencia', 0)
   FROM ensayo_turno`,
  `INSERT INTO cobros (id, negocio_id, turno_id, numero, mesa, cajero_id, cajero, total_centimos,
     vuelto_centimos, creado_en)
   SELECT cobro_id, $1::uuid, turno_id, numero, mesa, $2::uuid, $3, total, 0, recibido + interval '40 minutes'
   FROM ensayo_pedido`,
  `INSERT INTO pagos_de_cobro (negocio_id, cobro_id, medio, monto_centimos, recibido_centimos)
   SELECT $1::uuid, cobro_id, 'efectivo', total, total FROM ensayo_pedido`,
  `INSERT INTO claves_de_cobro (negocio_id, clave, huella, cobro_id, vence_en)
   SELECT $1::uuid, clave, encode(sha256(convert_to(clave::text, 'UTF8')), 'hex'), cobro_id,
     recibido + interval '1 day'
   FROM (SELECT gen_random_uuid() AS clave, cobro_id, recibido FROM ensayo_pedido) AS c`,
  `INSERT INTO pedidos (id, negocio_id, mesa_id, mesa_nombre, numero, estado, total_centimos, recibido_en,
     cobro_id, cobrado_en)
   SELECT id, $1::uuid, mesa_id, mesa, numero, 'entregado', total, recibido, cobro_id,
     recibido + interval '40 minutes'
   FROM ensayo_pedido`,
  `INSERT INTO lineas_de_pedido (negocio_id, pedido_id, indice, producto_id, producto, tamano_id, tamano,
     precio_unitario_centimos, cantidad, subtotal_centimos, sabores, toppings, estacion_id, foto)
   SELECT $1::uuid, l.pedido_id, l.indice, o.producto_id, o.producto, o.tamano_id, o.tamano, o.precio,
     l.cantidad, o.precio * l.cantidad, '[]'::jsonb, o.toppings, o.estacion_id, o.foto
   FROM ensayo_linea l JOIN ensayo_oferta o ON o.n = l.oferta`,
  `INSERT INTO comandas (id, negocio_id, pedido_id, estacion_id, estado, creada_en, vista_en, lista_en)
   SELECT uuidv7(p.recibido - clock_timestamp()), $1::uuid, p.id, e.estacion_id, 'lista', p.recibido,
     p.recibido + interval '15 seconds', p.recibido + interval '8 minutes'
   FROM ensayo_pedido p
   JOIN (SELECT DISTINCT l.pedido_id, o.estacion_id FROM ensayo_linea l JOIN ensayo_oferta o ON o.n = l.oferta) e
     ON e.pedido_id = p.id`,
  `INSERT INTO reservas (id, negocio_id, pedido_id) SELECT reserva_id, $1::uuid, id FROM ensayo_pedido`,
  `INSERT INTO movimientos_de_existencia (id, negocio_id, reserva_id, existencia_id, cantidad, motivo,
     pedido_numero, creado_en)
   SELECT uuidv7(p.recibido - clock_timestamp()), $1::uuid, p.reserva_id, o.existencia_id, -1, 'reserva',
     p.numero, p.recibido
   FROM ensayo_pedido p JOIN ensayo_oferta o ON o.n = 0 WHERE p.controlado`,
  `UPDATE existencias x SET cantidad = x.cantidad - (SELECT count(*) FROM ensayo_pedido WHERE controlado)
   FROM ensayo_oferta o WHERE o.n = 0 AND x.id = o.existencia_id`,
  `INSERT INTO claves_de_idempotencia (negocio_id, clave, huella, pedido_id, vence_en)
   SELECT $1::uuid, clave, encode(sha256(convert_to(clave::text, 'UTF8')), 'hex'), id, recibido + interval '1 day'
   FROM (SELECT gen_random_uuid() AS clave, id, recibido FROM ensayo_pedido) AS c`,
];

const CONTADORES = [
  `INSERT INTO contadores_de_pedidos (negocio_id, ultimo) SELECT $1::uuid, max(numero) FROM ensayo_pedido
   ON CONFLICT (negocio_id) DO UPDATE SET ultimo = greatest(contadores_de_pedidos.ultimo, excluded.ultimo)`,
  `INSERT INTO contadores_de_notas (negocio_id, ultimo) SELECT $1::uuid, max(numero) FROM ensayo_pedido
   ON CONFLICT (negocio_id) DO UPDATE SET ultimo = greatest(contadores_de_notas.ultimo, excluded.ultimo)`,
];

export async function generarHistorial(
  tx: Prisma.TransactionClient,
  { negocioId, dias, pedidosPorDia, mesas, cajero }: OpcionesDeHistorial,
): Promise<number> {
  if (dias < 1 || pedidosPorDia < 1) return 0;
  for (const tabla of TABLAS.split(';')) await tx.$executeRawUnsafe(tabla);
  if ((await tx.$executeRawUnsafe(OFERTAS, negocioId)) === 0)
    throw new Error('El negocio no tiene productos sin stock para el historial.');
  const pedidos = await tx.$executeRawUnsafe(
    PEDIDOS,
    dias,
    pedidosPorDia,
    mesas.map(({ id }) => id),
    mesas.map(({ nombre }) => nombre),
  );
  await tx.$executeRawUnsafe(CONTROLADA, negocioId);
  await tx.$executeRawUnsafe(LINEAS);
  for (const sql of CON_STOCK) await tx.$executeRawUnsafe(sql);
  await tx.$executeRawUnsafe(TOTALES);
  await tx.$executeRawUnsafe(TURNOS);
  for (const sql of ESCRITURAS) {
    const parametros = [negocioId, cajero.id, cajero.nombre].slice(0, cuantos(sql));
    await tx.$executeRawUnsafe(sql, ...parametros);
  }
  for (const sql of CONTADORES) await tx.$executeRawUnsafe(sql, negocioId);
  return pedidos;
}

function cuantos(sql: string): number {
  return Math.max(0, ...[...sql.matchAll(/\$(\d)/g)].map(([, n]) => Number(n)));
}
