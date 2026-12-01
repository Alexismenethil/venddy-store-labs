CREATE TYPE "tipo_de_negocio" AS ENUM ('cafeteria', 'restaurante');
ALTER TABLE "negocios" ADD COLUMN "tipo" "tipo_de_negocio" NOT NULL DEFAULT 'cafeteria';
ALTER TABLE "temas_de_carta"
  ALTER COLUMN "paleta" DROP DEFAULT,
  ALTER COLUMN "paleta" DROP NOT NULL,
  ALTER COLUMN "tipografia" DROP DEFAULT,
  ALTER COLUMN "tipografia" DROP NOT NULL,
  ALTER COLUMN "forma_de_foto" DROP DEFAULT,
  ALTER COLUMN "forma_de_foto" DROP NOT NULL,
  ALTER COLUMN "estilo_de_fondo" DROP DEFAULT,
  ALTER COLUMN "estilo_de_fondo" DROP NOT NULL;
