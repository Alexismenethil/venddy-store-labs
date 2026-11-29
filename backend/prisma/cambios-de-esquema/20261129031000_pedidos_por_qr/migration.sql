-- CreateEnum
CREATE TYPE "estado_de_pedido" AS ENUM ('recibido', 'en_preparacion', 'listo', 'entregado', 'anulado');

-- CreateTable
CREATE TABLE "existencias" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "producto_id" UUID,
    "topping_id" UUID,
    "cantidad" INTEGER NOT NULL,

    CONSTRAINT "existencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservas" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "pedido_id" UUID NOT NULL,

    CONSTRAINT "reservas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimientos_de_existencia" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "reserva_id" UUID NOT NULL,
    "existencia_id" UUID NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "motivo" VARCHAR(24) NOT NULL DEFAULT 'reserva',

    CONSTRAINT "movimientos_de_existencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mesas" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,
    "token_resumen" CHAR(64) NOT NULL,
    "activa" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "mesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "mesa_id" UUID NOT NULL,
    "mesa_nombre" VARCHAR(60) NOT NULL,
    "numero" INTEGER NOT NULL,
    "estado" "estado_de_pedido" NOT NULL DEFAULT 'recibido',
    "total_centimos" BIGINT NOT NULL,
    "recibido_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contadores_de_pedidos" (
    "negocio_id" UUID NOT NULL,
    "ultimo" INTEGER NOT NULL,

    CONSTRAINT "contadores_de_pedidos_pkey" PRIMARY KEY ("negocio_id")
);

-- CreateTable
CREATE TABLE "lineas_de_pedido" (
    "negocio_id" UUID NOT NULL,
    "pedido_id" UUID NOT NULL,
    "indice" INTEGER NOT NULL,
    "producto_id" UUID NOT NULL,
    "producto" VARCHAR(80) NOT NULL,
    "tamano_id" UUID NOT NULL,
    "tamano" VARCHAR(40) NOT NULL,
    "precio_unitario_centimos" BIGINT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "nota" VARCHAR(140) NOT NULL DEFAULT '',
    "subtotal_centimos" BIGINT NOT NULL,
    "sabores" JSONB NOT NULL,
    "toppings" JSONB NOT NULL,

    CONSTRAINT "lineas_de_pedido_pkey" PRIMARY KEY ("negocio_id","pedido_id","indice")
);

-- CreateTable
CREATE TABLE "claves_de_idempotencia" (
    "negocio_id" UUID NOT NULL,
    "clave" UUID NOT NULL,
    "huella" CHAR(64) NOT NULL,
    "pedido_id" UUID,
    "vence_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "claves_de_idempotencia_pkey" PRIMARY KEY ("negocio_id","clave")
);

-- CreateIndex
CREATE UNIQUE INDEX "existencias_negocio_id_id_key" ON "existencias"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "existencias_negocio_id_producto_id_key" ON "existencias"("negocio_id", "producto_id");

-- CreateIndex
CREATE UNIQUE INDEX "existencias_negocio_id_topping_id_key" ON "existencias"("negocio_id", "topping_id");

-- CreateIndex
CREATE UNIQUE INDEX "reservas_negocio_id_id_key" ON "reservas"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "reservas_negocio_id_pedido_id_key" ON "reservas"("negocio_id", "pedido_id");

-- CreateIndex
CREATE INDEX "movimientos_de_existencia_negocio_id_existencia_id_idx" ON "movimientos_de_existencia"("negocio_id", "existencia_id");

-- CreateIndex
CREATE UNIQUE INDEX "movimientos_de_existencia_negocio_id_reserva_id_existencia__key" ON "movimientos_de_existencia"("negocio_id", "reserva_id", "existencia_id");

-- CreateIndex
CREATE UNIQUE INDEX "mesas_negocio_id_id_key" ON "mesas"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "mesas_negocio_id_token_resumen_key" ON "mesas"("negocio_id", "token_resumen");

-- CreateIndex
CREATE INDEX "pedidos_negocio_id_mesa_id_idx" ON "pedidos"("negocio_id", "mesa_id");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_negocio_id_id_key" ON "pedidos"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_negocio_id_numero_key" ON "pedidos"("negocio_id", "numero");

-- CreateIndex
CREATE INDEX "claves_de_idempotencia_negocio_id_pedido_id_idx" ON "claves_de_idempotencia"("negocio_id", "pedido_id");

-- AddForeignKey
ALTER TABLE "existencias" ADD CONSTRAINT "existencias_negocio_id_producto_id_fkey" FOREIGN KEY ("negocio_id", "producto_id") REFERENCES "productos"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "existencias" ADD CONSTRAINT "existencias_negocio_id_topping_id_fkey" FOREIGN KEY ("negocio_id", "topping_id") REFERENCES "toppings"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "existencias" ADD CONSTRAINT "existencias_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_negocio_id_pedido_id_fkey" FOREIGN KEY ("negocio_id", "pedido_id") REFERENCES "pedidos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_de_existencia" ADD CONSTRAINT "movimientos_de_existencia_negocio_id_reserva_id_fkey" FOREIGN KEY ("negocio_id", "reserva_id") REFERENCES "reservas"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_de_existencia" ADD CONSTRAINT "movimientos_de_existencia_negocio_id_existencia_id_fkey" FOREIGN KEY ("negocio_id", "existencia_id") REFERENCES "existencias"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

-- AddForeignKey
ALTER TABLE "mesas" ADD CONSTRAINT "mesas_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_negocio_id_mesa_id_fkey" FOREIGN KEY ("negocio_id", "mesa_id") REFERENCES "mesas"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contadores_de_pedidos" ADD CONSTRAINT "contadores_de_pedidos_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lineas_de_pedido" ADD CONSTRAINT "lineas_de_pedido_negocio_id_pedido_id_fkey" FOREIGN KEY ("negocio_id", "pedido_id") REFERENCES "pedidos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claves_de_idempotencia" ADD CONSTRAINT "claves_de_idempotencia_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claves_de_idempotencia" ADD CONSTRAINT "claves_de_idempotencia_negocio_id_pedido_id_fkey" FOREIGN KEY ("negocio_id", "pedido_id") REFERENCES "pedidos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Los importes de las copias admiten sumar varias líneas sin desbordar el entero del catálogo.
ALTER TABLE "mesas" ADD CHECK ("token_resumen" ~ '^[0-9a-f]{64}$');
ALTER TABLE "contadores_de_pedidos" ADD CHECK ("ultimo" > 0);
ALTER TABLE "pedidos" ADD CHECK ("numero" > 0 AND "total_centimos" >= 0);
ALTER TABLE "lineas_de_pedido" ADD CHECK (
  "indice" BETWEEN 0 AND 29 AND "cantidad" BETWEEN 1 AND 20 AND
  "precio_unitario_centimos" >= 0 AND "subtotal_centimos" = "precio_unitario_centimos" * "cantidad"
);
ALTER TABLE "claves_de_idempotencia" ADD CHECK ("huella" ~ '^[0-9a-f]{64}$');
ALTER TABLE "existencias" ADD CHECK (num_nonnulls("producto_id", "topping_id") = 1 AND "cantidad" >= 0);
ALTER TABLE "movimientos_de_existencia" ADD CHECK ("motivo" = 'reserva' AND "cantidad" < 0);

GRANT SELECT ON TABLE "mesas" TO "venddy_app";
GRANT SELECT, INSERT ON TABLE "pedidos", "lineas_de_pedido", "reservas", "movimientos_de_existencia" TO "venddy_app";
GRANT SELECT, INSERT, UPDATE ON TABLE "existencias", "contadores_de_pedidos" TO "venddy_app";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "claves_de_idempotencia" TO "venddy_app";

SELECT "aislar_por_negocio"(tabla)
FROM unnest(ARRAY[
  'mesas', 'pedidos', 'contadores_de_pedidos', 'lineas_de_pedido', 'claves_de_idempotencia',
  'existencias', 'reservas', 'movimientos_de_existencia'
]::regclass[]) AS tabla;
