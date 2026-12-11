import { TarjetaDeLectura } from '@/componentes/reportes/lectura-con-ia';
import { IconoIrA } from '@/componentes/ui/iconos';

const LECTURA = {
  titular: 'Vendiste S/ 4 820 esta semana, 18 % más que la anterior.',
  hallazgos: [
    'Las 5 p. m. son tu mejor hora: una de cada cuatro ventas.',
    'El capuchino lidera con 96 unidades.',
    'Yape ya es el 61 % de tus cobros.',
  ],
  sugerencia: 'Deja listos los capuchinos antes de las 5 p. m.',
};

export function VenddyConIa() {
  return (
    <div className="relative z-20 grid gap-28 px-6 pt-16 pb-28 sm:px-10 md:pt-24">
      <section
        aria-labelledby="titulo-crea"
        className="mx-auto grid w-full max-w-3xl justify-items-center text-center"
      >
        <h2 id="titulo-crea" className="portada-seccion">
          Cuéntale tu negocio. <em>La IA arma tu carta.</em>
        </h2>
        <p className="portada-apoyo">
          Describe lo que vendes y recibe el nombre, los colores y tu primera carta, lista para
          editar.
        </p>
        <form action="/crear" className="portada-idea group">
          <label htmlFor="idea-del-negocio" className="sr-only">
            Describe tu negocio
          </label>
          <input
            id="idea-del-negocio"
            name="idea"
            maxLength={500}
            autoComplete="off"
            placeholder="Una cafetería con postres caseros en Barranco"
          />
          <button type="submit" className="portada-boton">
            Crear con IA
            <span className="portada-boton-flecha">
              <IconoIrA className="size-4" />
            </span>
          </button>
        </form>
      </section>

      <section
        aria-labelledby="titulo-reportes-ia"
        className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <div className="text-center md:text-left">
          <h2 id="titulo-reportes-ia" className="portada-seccion">
            Tus ventas, <em>explicadas.</em>
          </h2>
          <p className="portada-apoyo md:mx-0">
            En Reportes, la IA lee tu período y te dice qué funcionó y qué probar mañana.
          </p>
        </div>
        <div aria-hidden="true" className="portada-muestra text-tinta">
          <TarjetaDeLectura lectura={LECTURA} cupo={{ usadas: 1, limite: 20, quedan: 19 }} />
        </div>
      </section>
    </div>
  );
}
