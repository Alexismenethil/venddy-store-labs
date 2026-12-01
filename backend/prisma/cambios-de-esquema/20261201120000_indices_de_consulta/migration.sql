BEGIN;

-- Con RLS, la igualdad de un enum no puede ser condición de índice: el estado va en el predicado.
CREATE INDEX comandas_pendientes ON comandas (negocio_id, estacion_id, creada_en) WHERE estado = 'pendiente';
CREATE INDEX comandas_listas ON comandas (negocio_id, estacion_id, lista_en) WHERE estado = 'lista';

COMMIT;
