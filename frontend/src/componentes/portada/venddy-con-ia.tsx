import { IconoChispa, IconoIrA } from '@/componentes/ui/iconos';

const FRECUENTES = ['Lee mis ventas de esta semana', '¿A qué hora vendo más?'];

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
        aria-labelledby="titulo-asistente-ia"
        className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <div className="text-center md:text-left">
          <h2 id="titulo-asistente-ia" className="portada-seccion">
            Pregúntale <em>a tu negocio.</em>
          </h2>
          <p className="portada-apoyo md:mx-0">
            Tu asistente vive en el panel y responde con tus ventas reales: qué se vendió más, tu
            mejor hora y cómo vas.
          </p>
        </div>
        <div aria-hidden="true" className="portada-muestra relative text-tinta">
          <div className="overflow-hidden rounded-[1.75rem] border border-linea bg-superficie shadow-media">
            <div className="flex items-center gap-3 px-5 pt-5 pb-4">
              <span className="grid size-10 place-items-center rounded-full bg-marca/10 text-marca-texto">
                <IconoChispa className="size-5" />
              </span>
              <div className="text-left">
                <p className="font-display text-xl leading-tight">Tu asistente</p>
                <p className="text-nota text-tinta-suave">
                  Te quedan 19 de 20 consultas a la IA hoy
                </p>
              </div>
            </div>
            <div className="grid gap-3 px-5 pb-6 text-left">
              <p className="max-w-[80%] justify-self-end rounded-[1.25rem] rounded-br-md bg-marca px-4 py-2.5 text-apoyo text-sobre-marca">
                ¿Qué vendí más esta semana?
              </p>
              <p className="max-w-[92%] rounded-[1.25rem] rounded-bl-md bg-fondo px-4 py-2.5 text-apoyo">
                El capuchino: 96 unidades, 18 % más que la semana pasada. A las 5 p. m. vendes uno
                de cada cuatro.
              </p>
              <p className="mt-2 text-[0.7rem] font-semibold tracking-[0.16em] text-tinta-suave uppercase">
                Preguntas frecuentes
              </p>
              <ul className="overflow-hidden rounded-3xl border border-linea">
                {FRECUENTES.map((texto) => (
                  <li
                    key={texto}
                    className="flex items-center justify-between border-b border-linea px-4 py-3 text-apoyo last:border-b-0"
                  >
                    {texto}
                    <span className="text-tinta-suave">→</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <span className="absolute -right-3 -bottom-5 grid size-14 place-items-center rounded-full bg-marca text-sobre-marca shadow-media">
            <IconoChispa className="size-6" />
          </span>
        </div>
      </section>
    </div>
  );
}
