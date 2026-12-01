import { campo } from '@/componentes/personal/estilos';
import type { ProductoAdministrado } from '@/lib/api-de-catalogo';

export function ControlDeStock({
  stock,
  control,
  cantidad,
  setControl,
  setCantidad,
}: {
  stock: ProductoAdministrado['stock'];
  control: boolean;
  cantidad: string;
  setControl: (activo: boolean) => void;
  setCantidad: (cantidad: string) => void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-display text-2xl">Stock</legend>
      <label className="flex min-h-11 items-center gap-2 text-apoyo font-semibold">
        <input
          type="checkbox"
          className="size-4 accent-marca"
          checked={control}
          onChange={(e) => setControl(e.target.checked)}
        />{' '}
        Controlar stock
      </label>
      {control &&
        (stock ? (
          <p className="text-apoyo text-tinta-suave">
            {stock.cantidad} unidades. Ajusta la cantidad en Stock.
          </p>
        ) : (
          <label className="grid gap-1 text-apoyo font-semibold">
            Cantidad inicial
            <input
              className={campo}
              type="number"
              min={0}
              max={2147483647}
              step={1}
              required
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </label>
        ))}
      {!control && stock && (
        <p className="text-apoyo text-tinta-suave">Se conservará el historial de movimientos.</p>
      )}
    </fieldset>
  );
}
