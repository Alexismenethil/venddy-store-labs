BEGIN;

-- CreateEnum
CREATE TYPE "medio_de_pago" AS ENUM ('efectivo', 'yape', 'plin', 'tarjeta', 'transferencia');

-- CreateEnum
CREATE TYPE "tipo_de_movimiento_de_caja" AS ENUM ('ingreso', 'retiro');

-- AlterEnum
ALTER TYPE "estado_de_comanda" ADD VALUE 'anulada';

-- DropIndex
DROP INDEX "movimientos_de_existencia_negocio_id_reserva_id_existencia__key";

-- AlterTable
ALTER TABLE "movimientos_de_existencia" ADD COLUMN     "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "origen_id" UUID,
ADD COLUMN     "personal_id" UUID;

-- AlterTable
ALTER TABLE "pedidos" ADD COLUMN     "anulado_en" TIMESTAMPTZ(3),
ADD COLUMN     "anulado_por_id" UUID,
ADD COLUMN     "cobrado_en" TIMESTAMPTZ(3),
ADD COLUMN     "cobro_id" UUID,
ADD COLUMN     "motivo_de_anulacion" VARCHAR(140);

-- AlterTable
ALTER TABLE "lineas_de_pedido" ADD COLUMN     "cantidad_retirada" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "turnos_de_caja" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "apertura_por_id" UUID NOT NULL,
    "abierto_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fondo_centimos" BIGINT NOT NULL,
    "cierre_por_id" UUID,
    "cerrado_en" TIMESTAMPTZ(3),
    "esperado_centimos" BIGINT,
    "contado_centimos" BIGINT,
    "diferencia_centimos" BIGINT,
    "observacion" VARCHAR(140),
    "totales_por_medio" JSONB,

    CONSTRAINT "turnos_de_caja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimientos_de_caja" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "turno_id" UUID NOT NULL,
    "tipo" "tipo_de_movimiento_de_caja" NOT NULL,
    "monto_centimos" BIGINT NOT NULL,
    "concepto" VARCHAR(140) NOT NULL,
    "personal_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_de_caja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cobros" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "turno_id" UUID NOT NULL,
    "numero" INTEGER NOT NULL,
    "mesa" VARCHAR(60) NOT NULL,
    "cajero_id" UUID NOT NULL,
    "cajero" VARCHAR(60) NOT NULL,
    "total_centimos" BIGINT NOT NULL,
    "vuelto_centimos" BIGINT NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cobros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pagos_de_cobro" (
    "negocio_id" UUID NOT NULL,
    "cobro_id" UUID NOT NULL,
    "medio" "medio_de_pago" NOT NULL,
    "monto_centimos" BIGINT NOT NULL,
    "recibido_centimos" BIGINT,

    CONSTRAINT "pagos_de_cobro_pkey" PRIMARY KEY ("negocio_id","cobro_id","medio")
);

-- CreateTable
CREATE TABLE "claves_de_cobro" (
    "negocio_id" UUID NOT NULL,
    "clave" UUID NOT NULL,
    "huella" CHAR(64) NOT NULL,
    "cobro_id" UUID,
    "vence_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "claves_de_cobro_pkey" PRIMARY KEY ("negocio_id","clave")
);

-- CreateTable
CREATE TABLE "contadores_de_notas" (
    "negocio_id" UUID NOT NULL,
    "ultimo" INTEGER NOT NULL,

    CONSTRAINT "contadores_de_notas_pkey" PRIMARY KEY ("negocio_id")
);

-- CreateTable
CREATE TABLE "retiros_de_pedido" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "pedido_id" UUID NOT NULL,
    "indice" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "devueltas" INTEGER NOT NULL,
    "motivo" VARCHAR(140) NOT NULL,
    "personal_id" UUID NOT NULL,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "anulacion" BOOLEAN NOT NULL,

    CONSTRAINT "retiros_de_pedido_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "turnos_de_caja_negocio_id_cerrado_en_idx" ON "turnos_de_caja"("negocio_id", "cerrado_en");

-- CreateIndex
CREATE UNIQUE INDEX "turnos_de_caja_negocio_id_id_key" ON "turnos_de_caja"("negocio_id", "id");

-- CreateIndex
CREATE INDEX "movimientos_de_caja_negocio_id_turno_id_idx" ON "movimientos_de_caja"("negocio_id", "turno_id");

-- CreateIndex
CREATE INDEX "cobros_negocio_id_turno_id_creado_en_idx" ON "cobros"("negocio_id", "turno_id", "creado_en");

-- CreateIndex
CREATE UNIQUE INDEX "cobros_negocio_id_id_key" ON "cobros"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "cobros_negocio_id_numero_key" ON "cobros"("negocio_id", "numero");

-- CreateIndex
CREATE INDEX "claves_de_cobro_negocio_id_cobro_id_idx" ON "claves_de_cobro"("negocio_id", "cobro_id");

-- CreateIndex
CREATE INDEX "retiros_de_pedido_negocio_id_pedido_id_idx" ON "retiros_de_pedido"("negocio_id", "pedido_id");

-- CreateIndex
CREATE UNIQUE INDEX "movimientos_de_existencia_negocio_id_origen_id_existencia_i_key" ON "movimientos_de_existencia"("negocio_id", "origen_id", "existencia_id");

-- CreateIndex
CREATE INDEX "pedidos_negocio_id_cobro_id_idx" ON "pedidos"("negocio_id", "cobro_id");

-- AddForeignKey
ALTER TABLE "turnos_de_caja" ADD CONSTRAINT "turnos_de_caja_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_de_caja" ADD CONSTRAINT "movimientos_de_caja_negocio_id_turno_id_fkey" FOREIGN KEY ("negocio_id", "turno_id") REFERENCES "turnos_de_caja"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cobros" ADD CONSTRAINT "cobros_negocio_id_turno_id_fkey" FOREIGN KEY ("negocio_id", "turno_id") REFERENCES "turnos_de_caja"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagos_de_cobro" ADD CONSTRAINT "pagos_de_cobro_negocio_id_cobro_id_fkey" FOREIGN KEY ("negocio_id", "cobro_id") REFERENCES "cobros"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claves_de_cobro" ADD CONSTRAINT "claves_de_cobro_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claves_de_cobro" ADD CONSTRAINT "claves_de_cobro_negocio_id_cobro_id_fkey" FOREIGN KEY ("negocio_id", "cobro_id") REFERENCES "cobros"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contadores_de_notas" ADD CONSTRAINT "contadores_de_notas_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_negocio_id_cobro_id_fkey" FOREIGN KEY ("negocio_id", "cobro_id") REFERENCES "cobros"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "retiros_de_pedido" ADD CONSTRAINT "retiros_de_pedido_negocio_id_pedido_id_indice_fkey" FOREIGN KEY ("negocio_id", "pedido_id", "indice") REFERENCES "lineas_de_pedido"("negocio_id", "pedido_id", "indice") ON DELETE CASCADE ON UPDATE CASCADE;


CREATE UNIQUE INDEX turno_activo_por_negocio ON turnos_de_caja (negocio_id) WHERE cerrado_en IS NULL;
CREATE INDEX pedidos_cuenta_abierta ON pedidos (negocio_id, mesa_id, recibido_en)
WHERE cobro_id IS NULL AND anulado_en IS NULL AND estado <> 'anulado';
CREATE UNIQUE INDEX movimientos_reserva_por_existencia
ON movimientos_de_existencia (negocio_id, reserva_id, existencia_id) WHERE motivo = 'reserva';

ALTER TABLE turnos_de_caja ADD CHECK (
  fondo_centimos >= 0 AND
  ((cerrado_en IS NULL AND num_nonnulls(cierre_por_id, esperado_centimos, contado_centimos, diferencia_centimos, observacion, totales_por_medio) = 0)
   OR (cerrado_en IS NOT NULL AND num_nonnulls(cierre_por_id, esperado_centimos, contado_centimos, diferencia_centimos, observacion, totales_por_medio) = 6
       AND esperado_centimos >= 0 AND contado_centimos >= 0 AND diferencia_centimos = contado_centimos - esperado_centimos
       AND (diferencia_centimos = 0 OR btrim(observacion) <> '')))
);
ALTER TABLE movimientos_de_caja ADD CHECK (monto_centimos > 0 AND btrim(concepto) <> '');
ALTER TABLE cobros ADD CHECK (numero > 0 AND total_centimos >= 0 AND vuelto_centimos >= 0);
ALTER TABLE pagos_de_cobro ADD CHECK (
  monto_centimos > 0 AND
  ((medio = 'efectivo' AND recibido_centimos IS NOT NULL AND recibido_centimos >= monto_centimos)
   OR (medio <> 'efectivo' AND recibido_centimos IS NULL))
);
ALTER TABLE claves_de_cobro ADD CHECK (huella ~ '^[0-9a-f]{64}$');
ALTER TABLE contadores_de_notas ADD CHECK (ultimo > 0);
ALTER TABLE retiros_de_pedido ADD CHECK (cantidad BETWEEN 1 AND 20 AND devueltas IN (0, cantidad) AND char_length(btrim(motivo)) >= 10);
ALTER TABLE pedidos ADD CHECK ((cobro_id IS NULL) = (cobrado_en IS NULL));
ALTER TABLE pedidos ADD CHECK (
  num_nonnulls(anulado_en, anulado_por_id, motivo_de_anulacion) = 0 OR
  (num_nonnulls(anulado_en, anulado_por_id, motivo_de_anulacion) = 3 AND estado = 'anulado' AND cobro_id IS NULL)
);
ALTER TABLE lineas_de_pedido DROP CONSTRAINT lineas_de_pedido_check;
ALTER TABLE lineas_de_pedido ADD CHECK (
  indice BETWEEN 0 AND 29 AND cantidad BETWEEN 1 AND 20 AND cantidad_retirada BETWEEN 0 AND cantidad
  AND precio_unitario_centimos >= 0 AND subtotal_centimos = precio_unitario_centimos * (cantidad - cantidad_retirada)
);
ALTER TABLE movimientos_de_existencia DROP CONSTRAINT movimientos_de_existencia_check;
ALTER TABLE movimientos_de_existencia ADD CHECK (
  (motivo = 'reserva' AND cantidad < 0 AND origen_id IS NULL AND personal_id IS NULL) OR
  (motivo = 'devolucion' AND cantidad > 0 AND origen_id IS NOT NULL AND personal_id IS NOT NULL)
);

SELECT "aislar_por_negocio"(tabla)
FROM unnest(ARRAY[
  'turnos_de_caja', 'movimientos_de_caja', 'cobros', 'pagos_de_cobro', 'claves_de_cobro', 'contadores_de_notas', 'retiros_de_pedido'
]::regclass[]) AS tabla;
GRANT SELECT, INSERT ON movimientos_de_caja, cobros, pagos_de_cobro, retiros_de_pedido TO venddy_app;
GRANT SELECT, INSERT, UPDATE ON turnos_de_caja, claves_de_cobro, contadores_de_notas TO venddy_app;
GRANT UPDATE (total_centimos, cobro_id, cobrado_en, anulado_en, anulado_por_id, motivo_de_anulacion) ON pedidos TO venddy_app;
GRANT UPDATE (cantidad_retirada, subtotal_centimos) ON lineas_de_pedido TO venddy_app;

COMMIT;
