BEGIN;

-- DropIndex
DROP INDEX "movimientos_de_existencia_negocio_id_existencia_id_idx";

-- AlterTable
ALTER TABLE "productos" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "existencias" ADD COLUMN     "activa" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "movimientos_de_existencia" ADD COLUMN     "autor" VARCHAR(60),
ADD COLUMN     "clave" UUID,
ADD COLUMN     "huella" CHAR(64),
ADD COLUMN     "nota" VARCHAR(140) NOT NULL DEFAULT '',
ADD COLUMN     "pedido_numero" INTEGER,
ALTER COLUMN "reserva_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "movimientos_de_existencia_negocio_id_existencia_id_id_idx" ON "movimientos_de_existencia"("negocio_id", "existencia_id", "id" DESC);


ALTER TABLE productos ADD CHECK (version > 0);

ALTER TABLE movimientos_de_existencia ADD CONSTRAINT movimientos_de_existencia_negocio_id_fkey
FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE ON UPDATE CASCADE;

SET CONSTRAINTS ALL IMMEDIATE;

-- El propietario también pasa por las políticas FORCE RLS.
DO $$
DECLARE negocio uuid;
BEGIN
  FOR negocio IN SELECT id FROM negocios LOOP
    PERFORM set_config('app.negocio_id', negocio::text, true);
    UPDATE movimientos_de_existencia AS m
    SET pedido_numero = p.numero,
        autor = CASE WHEN m.motivo = 'devolucion' THEN COALESCE(
          (SELECT personal.nombre FROM personal WHERE personal.id = m.personal_id), 'Personal retirado'
        ) END
    FROM reservas AS r JOIN pedidos AS p ON p.negocio_id = r.negocio_id AND p.id = r.pedido_id
    WHERE m.negocio_id = r.negocio_id AND m.reserva_id = r.id;
  END LOOP;
END $$;

ALTER TABLE movimientos_de_existencia DROP CONSTRAINT movimientos_de_existencia_check;
ALTER TABLE movimientos_de_existencia ADD CONSTRAINT movimientos_de_existencia_check CHECK (
  (clave IS NULL) = (huella IS NULL) AND (
    (motivo = 'reserva' AND cantidad < 0 AND reserva_id IS NOT NULL AND pedido_numero IS NOT NULL
      AND origen_id IS NULL AND personal_id IS NULL AND autor IS NULL AND clave IS NULL)
    OR (motivo = 'devolucion' AND cantidad > 0 AND reserva_id IS NOT NULL AND pedido_numero IS NOT NULL
      AND origen_id IS NOT NULL AND personal_id IS NOT NULL AND autor IS NOT NULL AND clave IS NULL)
    OR (reserva_id IS NULL AND pedido_numero IS NULL AND origen_id IS NULL AND personal_id IS NULL
      AND autor IS NOT NULL AND (motivo = 'conteo' OR (clave IS NOT NULL AND (
        (motivo = 'entrada' AND cantidad > 0) OR (motivo = 'merma' AND cantidad < 0)
      ))))
  )
);

CREATE UNIQUE INDEX movimientos_de_existencia_clave_unica
ON movimientos_de_existencia (negocio_id, clave) WHERE clave IS NOT NULL;

COMMIT;
