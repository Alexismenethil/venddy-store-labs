BEGIN;

-- CreateIndex
CREATE INDEX "cobros_negocio_id_creado_en_idx" ON "cobros"("negocio_id", "creado_en");

-- CreateIndex
CREATE INDEX "turnos_de_caja_negocio_id_abierto_en_idx" ON "turnos_de_caja"("negocio_id", "abierto_en");

CREATE INDEX pedidos_cobrados ON pedidos (negocio_id, cobrado_en) WHERE cobrado_en IS NOT NULL;
CREATE INDEX pedidos_anulados ON pedidos (negocio_id, anulado_en) WHERE anulado_en IS NOT NULL;

COMMIT;
