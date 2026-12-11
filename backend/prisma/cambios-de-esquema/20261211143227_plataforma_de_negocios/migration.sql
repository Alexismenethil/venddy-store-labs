-- AlterTable
ALTER TABLE "negocios" ADD COLUMN     "pagado_hasta" DATE NOT NULL DEFAULT (((now() AT TIME ZONE 'America/Lima') + interval '1 month')::date);

-- CreateTable
CREATE TABLE "sesiones_de_operador" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "correo" VARCHAR(254) NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "token_resumen" CHAR(64) NOT NULL,
    "creada_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vence_en" TIMESTAMPTZ(3) NOT NULL,
    "revocada_en" TIMESTAMPTZ(3),

    CONSTRAINT "sesiones_de_operador_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sesiones_de_operador_token_resumen_key" ON "sesiones_de_operador"("token_resumen");

ALTER TABLE "sesiones_de_operador" ADD CHECK ("token_resumen" ~ '^[0-9a-f]{64}$');

REVOKE UPDATE, DELETE ON "negocios" FROM "venddy_app";
GRANT INSERT ON "negocios" TO "venddy_app";
GRANT UPDATE ("estado", "pagado_hasta", "actualizado_en") ON "negocios" TO "venddy_app";

REVOKE UPDATE, DELETE ON "sesiones_de_operador" FROM "venddy_app";
GRANT SELECT, INSERT ON "sesiones_de_operador" TO "venddy_app";
GRANT UPDATE ("revocada_en") ON "sesiones_de_operador" TO "venddy_app";
