-- AlterTable
ALTER TABLE "temas_de_carta" ADD COLUMN     "plato_de_portada" UUID;

-- AlterTable
ALTER TABLE "negocios" ADD COLUMN     "correo_del_dueno" VARCHAR(254);

-- CreateTable
CREATE TABLE "consumos_de_ia" (
    "ambito" VARCHAR(300) NOT NULL,
    "fecha" DATE NOT NULL,
    "usadas" INTEGER NOT NULL DEFAULT 0,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consumos_de_ia_pkey" PRIMARY KEY ("ambito","fecha")
);

-- CreateIndex
CREATE UNIQUE INDEX "negocios_correo_del_dueno_key" ON "negocios"("correo_del_dueno");

ALTER TABLE "consumos_de_ia" ADD CHECK ("usadas" >= 0);

REVOKE DELETE ON "consumos_de_ia" FROM "venddy_app";
GRANT SELECT, INSERT, UPDATE ON "consumos_de_ia" TO "venddy_app";
