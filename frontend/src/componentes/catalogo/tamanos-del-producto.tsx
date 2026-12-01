import { botonSimple, campo } from '@/componentes/personal/estilos';
import { IconoMas } from '@/componentes/ui/iconos';
import type { ProductoEditable } from '@/lib/api-de-catalogo';
import { textoDeSoles } from '@/lib/montos';

export interface TamanoEnEdicion {
  clave: string;
  id?: string;
  nombre: string;
  precio: string;
  saboresMaximos: number;
  disponible: boolean;
}

export function nuevoTamano(clave: string): TamanoEnEdicion {
  return { clave, nombre: '', precio: '', saboresMaximos: 0, disponible: true };
}

export function editarTamano(
  { id, nombre, precioCentimos, saboresMaximos, disponible }: ProductoEditable['tamanos'][number],
  i: number,
): TamanoEnEdicion {
  return {
    clave: id ?? `cargado-${i}`,
    id,
    nombre,
    precio: textoDeSoles(precioCentimos),
    saboresMaximos,
    disponible: disponible ?? true,
  };
}

export function TamanosDelProducto({
  tamanos,
  actualizar,
  fallo,
}: {
  tamanos: TamanoEnEdicion[];
  actualizar: (nuevos: TamanoEnEdicion[]) => void;
  fallo: string;
}) {
  function cambiar(clave: string, datos: Partial<TamanoEnEdicion>) {
    actualizar(
      tamanos.map((actual) => (actual.clave === clave ? { ...actual, ...datos } : actual)),
    );
  }

  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-2 font-display text-2xl">Tamaños</legend>
      {fallo && (
        <p role="alert" className="text-apoyo font-semibold text-marca-texto">
          {fallo}
        </p>
      )}
      {tamanos.map((tamano, i) => (
        <div
          key={tamano.clave}
          className="grid gap-3 rounded-2xl border border-linea bg-superficie p-3 sm:grid-cols-2"
        >
          <label className="grid min-w-0 gap-1 text-apoyo font-semibold">
            Nombre
            <input
              className={campo}
              value={tamano.nombre}
              maxLength={40}
              required
              aria-label={`Nombre del tamaño ${i + 1}`}
              onChange={(e) => cambiar(tamano.clave, { nombre: e.target.value })}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-apoyo font-semibold">
            Precio en soles
            <input
              className={campo}
              value={tamano.precio}
              inputMode="decimal"
              placeholder="0.00"
              required
              aria-label={`Precio del tamaño ${i + 1}`}
              onChange={(e) => cambiar(tamano.clave, { precio: e.target.value })}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-apoyo font-semibold">
            Sabores máximos
            <input
              className={campo}
              type="number"
              min={0}
              max={20}
              step={1}
              required
              value={tamano.saboresMaximos}
              onChange={(e) => cambiar(tamano.clave, { saboresMaximos: e.target.valueAsNumber })}
            />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-h-11 items-center gap-2 text-apoyo font-semibold">
              <input
                type="checkbox"
                className="size-4 accent-marca"
                checked={tamano.disponible}
                onChange={(e) => cambiar(tamano.clave, { disponible: e.target.checked })}
              />{' '}
              Disponible
            </label>
            <button
              type="button"
              className={`${botonSimple} !px-2.5`}
              disabled={tamanos.length === 1}
              aria-label={`Quitar tamaño ${i + 1}`}
              onClick={() => actualizar(tamanos.filter(({ clave }) => clave !== tamano.clave))}
            >
              Quitar
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className={`${botonSimple} justify-self-start`}
        disabled={tamanos.length >= 8}
        onClick={() => actualizar([...tamanos, nuevoTamano(crypto.randomUUID())])}
      >
        <IconoMas className="size-4" /> Agregar tamaño
      </button>
    </fieldset>
  );
}
