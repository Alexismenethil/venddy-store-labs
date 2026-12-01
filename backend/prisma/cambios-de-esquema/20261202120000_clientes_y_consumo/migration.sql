-- CreateEnum
CREATE TYPE "proveedor_de_identidad" AS ENUM ('google', 'local');

-- CreateEnum
CREATE TYPE "consumo" AS ENUM ('mesa', 'llevar');

-- AlterTable
ALTER TABLE "pedidos" ADD COLUMN     "cliente_id" UUID,
ADD COLUMN     "cliente_nombre" VARCHAR(40) NOT NULL DEFAULT '',
ADD COLUMN     "consumo" "consumo" NOT NULL DEFAULT 'mesa';

-- CreateTable
CREATE TABLE "clientes" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "proveedor" "proveedor_de_identidad" NOT NULL,
    "sujeto" VARCHAR(255) NOT NULL,
    "correo" VARCHAR(254) NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "foto" VARCHAR(500),
    "registrado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultimo_ingreso_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones_de_cliente" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "cliente_id" UUID NOT NULL,
    "token_resumen" CHAR(64) NOT NULL,
    "creada_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vence_en" TIMESTAMPTZ(3) NOT NULL,
    "revocada_en" TIMESTAMPTZ(3),

    CONSTRAINT "sesiones_de_cliente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clientes_negocio_id_id_key" ON "clientes"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "clientes_negocio_id_proveedor_sujeto_key" ON "clientes"("negocio_id", "proveedor", "sujeto");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_de_cliente_token_resumen_key" ON "sesiones_de_cliente"("token_resumen");

-- CreateIndex
CREATE INDEX "sesiones_de_cliente_negocio_id_cliente_id_revocada_en_idx" ON "sesiones_de_cliente"("negocio_id", "cliente_id", "revocada_en");

-- AddForeignKey
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones_de_cliente" ADD CONSTRAINT "sesiones_de_cliente_negocio_id_cliente_id_fkey" FOREIGN KEY ("negocio_id", "cliente_id") REFERENCES "clientes"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_negocio_id_cliente_id_fkey" FOREIGN KEY ("negocio_id", "cliente_id") REFERENCES "clientes"("negocio_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;



ALTER TABLE "clientes" ADD CHECK ("correo" ~ '^[^@\s]+@[^@\s]+$');
ALTER TABLE "clientes" ADD CHECK (char_length(btrim("nombre")) >= 1);
ALTER TABLE "sesiones_de_cliente" ADD CHECK ("token_resumen" ~ '^[0-9a-f]{64}$');
ALTER TABLE "pedidos" ADD CHECK (char_length(btrim("cliente_nombre")) = char_length("cliente_nombre"));
CREATE INDEX "pedidos_por_cliente" ON "pedidos" ("negocio_id", "cliente_id", "recibido_en" DESC) WHERE "cliente_id" IS NOT NULL;
SELECT "aislar_por_negocio"('clientes'::regclass);
SELECT "aislar_por_negocio"('sesiones_de_cliente'::regclass);
GRANT SELECT, INSERT, UPDATE ON "clientes", "sesiones_de_cliente" TO "venddy_app";
