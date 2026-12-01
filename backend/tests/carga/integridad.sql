\set ON_ERROR_STOP on
\pset pager off
\if :{?patron}
\else
  \set patron '.*'
\endif

CREATE TEMP VIEW negocios_revisados AS
SELECT id FROM negocios WHERE subdominio ~ :'patron';

CREATE TEMP VIEW fallas AS
SELECT 'pedido-con-varias-claves' AS regla, pedido_id::text AS caso
FROM claves_de_idempotencia
WHERE pedido_id IS NOT NULL AND negocio_id IN (SELECT id FROM negocios_revisados)
GROUP BY negocio_id, pedido_id HAVING count(*) > 1
UNION ALL
SELECT 'pedido-sin-comanda', p.id::text FROM pedidos p
WHERE p.negocio_id IN (SELECT id FROM negocios_revisados) AND NOT EXISTS (
  SELECT 1 FROM comandas c WHERE c.negocio_id = p.negocio_id AND c.pedido_id = p.id)
UNION ALL
SELECT 'comanda-sin-lineas', c.id::text FROM comandas c
WHERE c.negocio_id IN (SELECT id FROM negocios_revisados) AND NOT EXISTS (
  SELECT 1 FROM lineas_de_pedido l
  WHERE l.negocio_id = c.negocio_id AND l.pedido_id = c.pedido_id AND l.estacion_id = c.estacion_id)
UNION ALL
SELECT 'pedido-sin-reserva-unica', p.id::text FROM pedidos p
WHERE p.negocio_id IN (SELECT id FROM negocios_revisados) AND (
  SELECT count(*) FROM reservas r WHERE r.negocio_id = p.negocio_id AND r.pedido_id = p.id) <> 1
UNION ALL
SELECT 'existencia-negativa', id::text FROM existencias
WHERE cantidad < 0 AND negocio_id IN (SELECT id FROM negocios_revisados)
UNION ALL
SELECT 'numero-de-pedido-repetido', min(id::text) FROM pedidos
WHERE negocio_id IN (SELECT id FROM negocios_revisados)
GROUP BY negocio_id, numero HAVING count(*) > 1
UNION ALL
SELECT 'numero-de-nota-repetido', min(id::text) FROM cobros
WHERE negocio_id IN (SELECT id FROM negocios_revisados)
GROUP BY negocio_id, numero HAVING count(*) > 1
UNION ALL
SELECT 'contador-de-pedidos-atrasado', c.negocio_id::text FROM contadores_de_pedidos c
WHERE c.negocio_id IN (SELECT id FROM negocios_revisados)
  AND c.ultimo < (SELECT max(p.numero) FROM pedidos p WHERE p.negocio_id = c.negocio_id)
UNION ALL
SELECT 'contador-de-notas-atrasado', c.negocio_id::text FROM contadores_de_notas c
WHERE c.negocio_id IN (SELECT id FROM negocios_revisados)
  AND c.ultimo < (SELECT max(n.numero) FROM cobros n WHERE n.negocio_id = c.negocio_id)
UNION ALL
SELECT 'cobro-descuadrado', c.id::text FROM cobros c
WHERE c.negocio_id IN (SELECT id FROM negocios_revisados) AND (
  c.total_centimos <> (SELECT coalesce(sum(pg.monto_centimos), 0) FROM pagos_de_cobro pg
    WHERE pg.negocio_id = c.negocio_id AND pg.cobro_id = c.id)
  OR c.total_centimos <> (SELECT coalesce(sum(p.total_centimos), 0) FROM pedidos p
    WHERE p.negocio_id = c.negocio_id AND p.cobro_id = c.id))
UNION ALL
SELECT 'clave-pendiente', clave::text FROM claves_de_idempotencia
WHERE pedido_id IS NULL AND negocio_id IN (SELECT id FROM negocios_revisados)
UNION ALL
SELECT 'clave-pendiente', clave::text FROM claves_de_cobro
WHERE cobro_id IS NULL AND negocio_id IN (SELECT id FROM negocios_revisados);

SELECT
  (SELECT count(*) FROM negocios_revisados) AS negocios,
  (SELECT count(*) FROM pedidos WHERE negocio_id IN (SELECT id FROM negocios_revisados)) AS pedidos,
  (SELECT count(*) FROM cobros WHERE negocio_id IN (SELECT id FROM negocios_revisados)) AS cobros;

SELECT regla, count(*) AS casos, min(caso) AS ejemplo FROM fallas GROUP BY regla ORDER BY regla;

SELECT NOT EXISTS (SELECT 1 FROM fallas) AS aprobada \gset
\if :aprobada
  \echo Integridad aprobada
\else
  DO $$ BEGIN RAISE EXCEPTION 'Integridad incumplida: revisa las reglas listadas.'; END $$;
\endif
