import type { CatalogoAdministrado, ProductoEditable } from '@/lib/api-de-catalogo';

export function OpcionesDelProducto({
  catalogo,
  sabores,
  toppings,
  cambiarSabores,
  cambiarToppings,
  fallo,
}: {
  catalogo: CatalogoAdministrado;
  sabores: string[];
  toppings: NonNullable<ProductoEditable['toppings']>;
  cambiarSabores: (ids: string[]) => void;
  cambiarToppings: (toppings: NonNullable<ProductoEditable['toppings']>) => void;
  fallo: string;
}) {
  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-display text-2xl">Sabores</legend>
        {fallo && (
          <p role="alert" className="text-apoyo font-semibold text-marca-texto">
            {fallo}
          </p>
        )}
        {!catalogo.sabores.length ? (
          <p className="text-apoyo text-tinta-suave">Agrega opciones desde Sabores.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {catalogo.sabores.map((sabor) => (
              <label
                key={sabor.id}
                className="relative flex min-h-11 cursor-pointer items-center rounded-full border border-linea bg-fondo px-3 text-apoyo has-checked:bg-marca has-checked:text-sobre-marca has-focus-visible:outline-2 has-focus-visible:outline-acento"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={sabores.includes(sabor.id)}
                  onChange={(evento) =>
                    cambiarSabores(
                      evento.target.checked
                        ? [...sabores, sabor.id]
                        : sabores.filter((id) => id !== sabor.id),
                    )
                  }
                />
                {sabor.nombre}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-2 font-display text-2xl">Toppings</legend>
        {!catalogo.toppings.length && (
          <p className="text-apoyo text-tinta-suave">Agrega opciones desde Toppings.</p>
        )}
        {catalogo.toppings.map((topping) => {
          const seleccion = toppings.find(({ id }) => topping.id === id);
          return (
            <div
              key={topping.id}
              className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border border-linea px-3"
            >
              <label className="flex items-center gap-2 text-apoyo">
                <input
                  type="checkbox"
                  className="size-4 accent-marca"
                  checked={Boolean(seleccion)}
                  onChange={(e) =>
                    cambiarToppings(
                      e.target.checked
                        ? [...toppings, { id: topping.id, incluido: false }]
                        : toppings.filter(({ id }) => id !== topping.id),
                    )
                  }
                />{' '}
                {topping.nombre}
              </label>
              {seleccion && (
                <label className="flex items-center gap-2 text-apoyo">
                  <input
                    type="checkbox"
                    className="size-4 accent-marca"
                    aria-label={`Incluido: ${topping.nombre}`}
                    checked={seleccion.incluido}
                    onChange={(e) =>
                      cambiarToppings(
                        toppings.map((t) =>
                          t.id === topping.id ? { ...t, incluido: e.target.checked } : t,
                        ),
                      )
                    }
                  />
                  Incluido
                </label>
              )}
            </div>
          );
        })}
      </fieldset>
    </>
  );
}
