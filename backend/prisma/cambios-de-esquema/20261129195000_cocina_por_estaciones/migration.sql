BEGIN;

-- CreateEnum
CREATE TYPE "estado_de_comanda" AS ENUM ('pendiente', 'lista');

-- AlterTable
ALTER TABLE "lineas_de_pedido" ADD COLUMN     "estacion_id" UUID,
ADD COLUMN     "foto" TEXT;

-- CreateTable
CREATE TABLE "estaciones" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,
    "orden" INTEGER NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "estaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "secciones_en_estacion" (
    "negocio_id" UUID NOT NULL,
    "seccion_id" UUID NOT NULL,
    "estacion_id" UUID NOT NULL,

    CONSTRAINT "secciones_en_estacion_pkey" PRIMARY KEY ("negocio_id","seccion_id")
);

-- CreateTable
CREATE TABLE "personal_en_estacion" (
    "negocio_id" UUID NOT NULL,
    "estacion_id" UUID NOT NULL,
    "personal_id" UUID NOT NULL,

    CONSTRAINT "personal_en_estacion_pkey" PRIMARY KEY ("negocio_id","estacion_id","personal_id")
);

-- CreateTable
CREATE TABLE "comandas" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "pedido_id" UUID NOT NULL,
    "estacion_id" UUID NOT NULL,
    "estado" "estado_de_comanda" NOT NULL DEFAULT 'pendiente',
    "creada_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vista_en" TIMESTAMPTZ(3),
    "lista_en" TIMESTAMPTZ(3),

    CONSTRAINT "comandas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "estaciones_negocio_id_id_key" ON "estaciones"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "estaciones_negocio_id_orden_key" ON "estaciones"("negocio_id", "orden");

-- CreateIndex
CREATE INDEX "secciones_en_estacion_negocio_id_estacion_id_idx" ON "secciones_en_estacion"("negocio_id", "estacion_id");

-- CreateIndex
CREATE INDEX "personal_en_estacion_negocio_id_personal_id_idx" ON "personal_en_estacion"("negocio_id", "personal_id");

-- CreateIndex
CREATE INDEX "comandas_negocio_id_estacion_id_estado_creada_en_idx" ON "comandas"("negocio_id", "estacion_id", "estado", "creada_en");

-- CreateIndex
CREATE UNIQUE INDEX "comandas_negocio_id_pedido_id_estacion_id_key" ON "comandas"("negocio_id", "pedido_id", "estacion_id");

-- CreateIndex
CREATE INDEX "lineas_de_pedido_negocio_id_pedido_id_estacion_id_idx" ON "lineas_de_pedido"("negocio_id", "pedido_id", "estacion_id");

-- AddForeignKey
ALTER TABLE "lineas_de_pedido" ADD CONSTRAINT "lineas_de_pedido_negocio_id_estacion_id_fkey" FOREIGN KEY ("negocio_id", "estacion_id") REFERENCES "estaciones"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "estaciones" ADD CONSTRAINT "estaciones_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "secciones_en_estacion" ADD CONSTRAINT "secciones_en_estacion_negocio_id_seccion_id_fkey" FOREIGN KEY ("negocio_id", "seccion_id") REFERENCES "secciones"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "secciones_en_estacion" ADD CONSTRAINT "secciones_en_estacion_negocio_id_estacion_id_fkey" FOREIGN KEY ("negocio_id", "estacion_id") REFERENCES "estaciones"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_en_estacion" ADD CONSTRAINT "personal_en_estacion_negocio_id_estacion_id_fkey" FOREIGN KEY ("negocio_id", "estacion_id") REFERENCES "estaciones"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_en_estacion" ADD CONSTRAINT "personal_en_estacion_negocio_id_personal_id_fkey" FOREIGN KEY ("negocio_id", "personal_id") REFERENCES "personal"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comandas" ADD CONSTRAINT "comandas_negocio_id_pedido_id_fkey" FOREIGN KEY ("negocio_id", "pedido_id") REFERENCES "pedidos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comandas" ADD CONSTRAINT "comandas_negocio_id_estacion_id_fkey" FOREIGN KEY ("negocio_id", "estacion_id") REFERENCES "estaciones"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;


CREATE UNIQUE INDEX "estaciones_negocio_nombre_unico" ON "estaciones" ("negocio_id", lower("nombre"));

INSERT INTO estaciones (negocio_id, nombre, orden)
SELECT id, 'Cocina', 0 FROM negocios;

DO $$
DECLARE negocio uuid;
BEGIN
  FOR negocio IN SELECT id FROM negocios LOOP
    PERFORM set_config('app.negocio_id', negocio::text, true);

    UPDATE lineas_de_pedido l
    SET estacion_id = e.id, foto = (
      SELECT p.foto FROM productos p WHERE p.negocio_id = negocio AND p.id = l.producto_id
    )
    FROM estaciones e
    WHERE e.negocio_id = negocio AND l.negocio_id = negocio;

    INSERT INTO comandas (negocio_id, pedido_id, estacion_id, estado, creada_en, vista_en, lista_en)
    SELECT p.negocio_id, p.id, e.id,
      CASE WHEN p.estado IN ('listo', 'entregado') THEN 'lista' ELSE 'pendiente' END::estado_de_comanda,
      p.recibido_en,
      CASE WHEN p.estado IN ('en_preparacion', 'listo', 'entregado') THEN p.recibido_en END,
      CASE WHEN p.estado IN ('listo', 'entregado') THEN p.recibido_en END
    FROM pedidos p JOIN estaciones e ON e.negocio_id = p.negocio_id
    WHERE p.negocio_id = negocio;
  END LOOP;
END $$;

SET CONSTRAINTS ALL IMMEDIATE;
ALTER TABLE lineas_de_pedido ALTER COLUMN estacion_id SET NOT NULL;

-- Compatibilidad con el escritor del avance anterior durante una reversión.
CREATE FUNCTION completar_linea_anterior() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT id INTO NEW.estacion_id FROM estaciones
  WHERE negocio_id = NEW.negocio_id AND activa ORDER BY orden LIMIT 1;
  IF NEW.estacion_id IS NULL THEN
    INSERT INTO estaciones (negocio_id, nombre, orden)
    VALUES (NEW.negocio_id, 'Cocina', 0) ON CONFLICT DO NOTHING;
    SELECT id INTO NEW.estacion_id FROM estaciones
    WHERE negocio_id = NEW.negocio_id AND activa ORDER BY orden LIMIT 1;
  END IF;
  SELECT foto INTO NEW.foto FROM productos
  WHERE negocio_id = NEW.negocio_id AND id = NEW.producto_id;
  INSERT INTO comandas (negocio_id, pedido_id, estacion_id)
  VALUES (NEW.negocio_id, NEW.pedido_id, NEW.estacion_id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER completar_linea_anterior
BEFORE INSERT ON lineas_de_pedido FOR EACH ROW
WHEN (NEW.estacion_id IS NULL) EXECUTE FUNCTION completar_linea_anterior();

SELECT "aislar_por_negocio"(tabla)
FROM unnest(ARRAY['estaciones', 'secciones_en_estacion', 'personal_en_estacion', 'comandas']::regclass[]) AS tabla;
GRANT SELECT, INSERT, UPDATE ON estaciones, secciones_en_estacion, personal_en_estacion, comandas TO venddy_app;
GRANT DELETE ON personal_en_estacion TO venddy_app;
GRANT UPDATE (estado) ON pedidos TO venddy_app;

COMMIT;
