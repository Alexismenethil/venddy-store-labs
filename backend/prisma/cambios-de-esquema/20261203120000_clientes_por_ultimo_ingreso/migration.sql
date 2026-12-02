CREATE INDEX "clientes_por_ultimo_ingreso" ON "clientes" ("negocio_id", "ultimo_ingreso_en" DESC, "id" DESC);
