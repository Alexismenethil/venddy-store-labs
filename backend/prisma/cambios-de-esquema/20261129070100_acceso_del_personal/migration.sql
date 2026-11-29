-- CreateEnum
CREATE TYPE "rol_de_personal" AS ENUM ('administrador', 'caja', 'preparacion');

-- CreateTable
CREATE TABLE "personal" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,
    "rol" "rol_de_personal" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "pin_resumen" VARCHAR(180) NOT NULL,
    "intentos_fallidos" INTEGER NOT NULL DEFAULT 0,
    "bloqueado_hasta" TIMESTAMPTZ(3),

    CONSTRAINT "personal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones_de_personal" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "personal_id" UUID NOT NULL,
    "token_resumen" CHAR(64) NOT NULL,
    "creada_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vence_en" TIMESTAMPTZ(3) NOT NULL,
    "revocada_en" TIMESTAMPTZ(3),

    CONSTRAINT "sesiones_de_personal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "personal_negocio_id_id_key" ON "personal"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_de_personal_token_resumen_key" ON "sesiones_de_personal"("token_resumen");

-- CreateIndex
CREATE INDEX "sesiones_de_personal_negocio_id_personal_id_revocada_en_idx" ON "sesiones_de_personal"("negocio_id", "personal_id", "revocada_en");

-- AddForeignKey
ALTER TABLE "personal" ADD CONSTRAINT "personal_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesiones_de_personal" ADD CONSTRAINT "sesiones_de_personal_negocio_id_personal_id_fkey" FOREIGN KEY ("negocio_id", "personal_id") REFERENCES "personal"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "personal" ADD CHECK ("intentos_fallidos" >= 0);
ALTER TABLE "personal" ADD CHECK ("pin_resumen" ~ '^scrypt\$[0-9]+\$[0-9]+\$[0-9]+\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$');
ALTER TABLE "sesiones_de_personal" ADD CHECK ("token_resumen" ~ '^[0-9a-f]{64}$');
CREATE UNIQUE INDEX "personal_negocio_nombre_unico" ON "personal" ("negocio_id", lower("nombre"));
CREATE UNIQUE INDEX "mesas_negocio_nombre_unico" ON "mesas" ("negocio_id", lower("nombre"));
SELECT "aislar_por_negocio"('personal'::regclass);
SELECT "aislar_por_negocio"('sesiones_de_personal'::regclass);
GRANT SELECT, INSERT, UPDATE ON "personal", "sesiones_de_personal" TO "venddy_app";
GRANT INSERT, UPDATE ON "mesas" TO "venddy_app";
