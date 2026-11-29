-- CreateEnum
CREATE TYPE "id_de_paleta" AS ENUM ('venddy', 'terracota', 'bosque', 'ciruela', 'oceano', 'carbon');

-- CreateEnum
CREATE TYPE "id_de_tipografia" AS ENUM ('editorial', 'moderna', 'clasica', 'redonda');

-- CreateEnum
CREATE TYPE "forma_de_foto" AS ENUM ('arco', 'redondeada', 'recta');

-- CreateEnum
CREATE TYPE "estilo_de_fondo" AS ENUM ('liso', 'papel', 'foto');

-- CreateEnum
CREATE TYPE "estado_de_negocio" AS ENUM ('activo', 'suspendido');

-- CreateTable
CREATE TABLE "temas_de_carta" (
    "negocio_id" UUID NOT NULL,
    "paleta" "id_de_paleta" NOT NULL DEFAULT 'venddy',
    "color_fondo" CHAR(7),
    "color_marca" CHAR(7),
    "color_acento" CHAR(7),
    "tipografia" "id_de_tipografia" NOT NULL DEFAULT 'editorial',
    "forma_de_foto" "forma_de_foto" NOT NULL DEFAULT 'arco',
    "estilo_de_fondo" "estilo_de_fondo" NOT NULL DEFAULT 'papel',
    "foto_de_fondo" TEXT,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "temas_de_carta_pkey" PRIMARY KEY ("negocio_id")
);

-- CreateTable
CREATE TABLE "secciones" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(60) NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "secciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "seccion_id" UUID NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "descripcion" VARCHAR(280),
    "foto" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "disponible" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tamanos" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,
    "precio_centimos" INTEGER NOT NULL,
    "sabores_maximos" INTEGER NOT NULL DEFAULT 0,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "disponible" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tamanos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sabores" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,
    "foto" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "disponible" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "sabores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "toppings" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "negocio_id" UUID NOT NULL,
    "nombre" VARCHAR(40) NOT NULL,
    "precio_centimos" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "disponible" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "toppings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "productos_sabores" (
    "negocio_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "sabor_id" UUID NOT NULL,

    CONSTRAINT "productos_sabores_pkey" PRIMARY KEY ("negocio_id","producto_id","sabor_id")
);

-- CreateTable
CREATE TABLE "productos_toppings" (
    "negocio_id" UUID NOT NULL,
    "producto_id" UUID NOT NULL,
    "topping_id" UUID NOT NULL,
    "incluido" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "productos_toppings_pkey" PRIMARY KEY ("negocio_id","producto_id","topping_id")
);

-- CreateTable
CREATE TABLE "negocios" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "subdominio" VARCHAR(63) NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "estado" "estado_de_negocio" NOT NULL DEFAULT 'activo',
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "negocios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "secciones_negocio_id_orden_idx" ON "secciones"("negocio_id", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "secciones_negocio_id_id_key" ON "secciones"("negocio_id", "id");

-- CreateIndex
CREATE INDEX "productos_negocio_id_seccion_id_orden_idx" ON "productos"("negocio_id", "seccion_id", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "productos_negocio_id_id_key" ON "productos"("negocio_id", "id");

-- CreateIndex
CREATE INDEX "tamanos_negocio_id_producto_id_orden_idx" ON "tamanos"("negocio_id", "producto_id", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "sabores_negocio_id_id_key" ON "sabores"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "toppings_negocio_id_id_key" ON "toppings"("negocio_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "negocios_subdominio_key" ON "negocios"("subdominio");

-- AddForeignKey
ALTER TABLE "temas_de_carta" ADD CONSTRAINT "temas_de_carta_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "secciones" ADD CONSTRAINT "secciones_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_negocio_id_seccion_id_fkey" FOREIGN KEY ("negocio_id", "seccion_id") REFERENCES "secciones"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tamanos" ADD CONSTRAINT "tamanos_negocio_id_producto_id_fkey" FOREIGN KEY ("negocio_id", "producto_id") REFERENCES "productos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sabores" ADD CONSTRAINT "sabores_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "toppings" ADD CONSTRAINT "toppings_negocio_id_fkey" FOREIGN KEY ("negocio_id") REFERENCES "negocios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos_sabores" ADD CONSTRAINT "productos_sabores_negocio_id_producto_id_fkey" FOREIGN KEY ("negocio_id", "producto_id") REFERENCES "productos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos_sabores" ADD CONSTRAINT "productos_sabores_negocio_id_sabor_id_fkey" FOREIGN KEY ("negocio_id", "sabor_id") REFERENCES "sabores"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos_toppings" ADD CONSTRAINT "productos_toppings_negocio_id_producto_id_fkey" FOREIGN KEY ("negocio_id", "producto_id") REFERENCES "productos"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos_toppings" ADD CONSTRAINT "productos_toppings_negocio_id_topping_id_fkey" FOREIGN KEY ("negocio_id", "topping_id") REFERENCES "toppings"("negocio_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reglas que el esquema de Prisma no expresa
ALTER TABLE "negocios" ADD CONSTRAINT "negocios_subdominio_formato"
  CHECK ("subdominio" ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$');
ALTER TABLE "temas_de_carta" ADD CONSTRAINT "temas_de_carta_colores_formato" CHECK (
  ("color_fondo" IS NULL OR "color_fondo" ~ '^#[0-9A-F]{6}$') AND
  ("color_marca" IS NULL OR "color_marca" ~ '^#[0-9A-F]{6}$') AND
  ("color_acento" IS NULL OR "color_acento" ~ '^#[0-9A-F]{6}$')
);
ALTER TABLE "tamanos" ADD CONSTRAINT "tamanos_precio_no_negativo" CHECK ("precio_centimos" >= 0);
ALTER TABLE "tamanos" ADD CONSTRAINT "tamanos_sabores_maximos_no_negativos" CHECK ("sabores_maximos" >= 0);
ALTER TABLE "toppings" ADD CONSTRAINT "toppings_precio_no_negativo" CHECK ("precio_centimos" >= 0);

-- Permisos del rol de aplicación: el registro de negocios es de solo lectura
REVOKE ALL ON TABLE "negocios" FROM "venddy_app";
GRANT SELECT ON TABLE "negocios" TO "venddy_app";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  "temas_de_carta", "secciones", "productos", "tamanos", "sabores", "toppings",
  "productos_sabores", "productos_toppings"
TO "venddy_app";

-- Aislamiento por negocio: RLS habilitado y forzado en cada tabla con negocio_id
CREATE FUNCTION "aislar_por_negocio"(tabla regclass) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', tabla);
  EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', tabla);
  EXECUTE format(
    'CREATE POLICY aislamiento_por_negocio ON %s '
    'USING (negocio_id = nullif(current_setting(%L, true), %L)::uuid) '
    'WITH CHECK (negocio_id = nullif(current_setting(%L, true), %L)::uuid)',
    tabla, 'app.negocio_id', '', 'app.negocio_id', ''
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION "aislar_por_negocio"(regclass) FROM PUBLIC;

SELECT "aislar_por_negocio"(tabla)
FROM unnest(ARRAY[
  'temas_de_carta', 'secciones', 'productos', 'tamanos', 'sabores', 'toppings',
  'productos_sabores', 'productos_toppings'
]::regclass[]) AS tabla;
