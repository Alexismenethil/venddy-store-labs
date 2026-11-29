\set ON_ERROR_STOP on
SELECT p.id, p.numero,
  (SELECT count(*) FROM reservas r WHERE r.negocio_id = p.negocio_id AND r.pedido_id = p.id) AS reservas,
  (SELECT coalesce(sum(m.cantidad), 0) FROM movimientos_de_existencia m
    JOIN reservas r ON r.negocio_id = m.negocio_id AND r.id = m.reserva_id
    WHERE r.negocio_id = p.negocio_id AND r.pedido_id = p.id) AS stock_descontado
FROM claves_de_idempotencia i
JOIN pedidos p ON p.negocio_id = i.negocio_id AND p.id = i.pedido_id
WHERE i.clave = :'clave_rafaga'::uuid;

SELECT
  (SELECT count(*) FROM claves_de_idempotencia WHERE clave = :'clave_rafaga'::uuid AND pedido_id IS NOT NULL) = 1
  AND (SELECT count(*) FROM reservas r JOIN claves_de_idempotencia i
    ON r.negocio_id = i.negocio_id AND r.pedido_id = i.pedido_id WHERE i.clave = :'clave_rafaga'::uuid) = 1
  AND (SELECT count(*) = 1 AND sum(m.cantidad) = -1 FROM movimientos_de_existencia m
    JOIN reservas r ON m.negocio_id = r.negocio_id AND m.reserva_id = r.id
    JOIN claves_de_idempotencia i ON r.negocio_id = i.negocio_id AND r.pedido_id = i.pedido_id
    WHERE i.clave = :'clave_rafaga'::uuid)
  AND NOT EXISTS (SELECT 1 FROM existencias WHERE cantidad < 0)
  AND NOT EXISTS (SELECT 1 FROM claves_de_idempotencia WHERE pedido_id IS NULL)
  AS aprobado
\gset
\if :aprobado
  \echo EQ03 aprobado
\else
  \warn EQ03 incumplido
  SELECT 1 / 0;
\endif
