'use client';

import { IconoSiguiente } from '@/componentes/ui/iconos';
import { credencialDePrueba } from '@/lib/api-de-clientes';
import { Avatar } from './avatar';

export const CUENTAS_DE_PRUEBA = [
  { nombre: 'Valeria Ríos', correo: 'valeria.rios@correo.test' },
  { nombre: 'Diego Paredes', correo: 'diego.paredes@correo.test' },
  { nombre: 'Camila Quispe', correo: 'camila.quispe@correo.test' },
];

export function CuentasDePrueba({
  deshabilitado,
  alElegir,
}: {
  deshabilitado: boolean;
  alElegir: (credencial: string) => void;
}) {
  return (
    <section aria-labelledby="cuentas-de-prueba" className="space-y-2.5">
      <div className="flex items-center gap-3">
        <h3 id="cuentas-de-prueba" className="rotulo shrink-0 text-tinta-suave">
          Cuentas de prueba
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-linea" />
      </div>
      <ul className="space-y-2">
        {CUENTAS_DE_PRUEBA.map(({ nombre, correo }) => (
          <li key={correo}>
            <button
              type="button"
              disabled={deshabilitado}
              onClick={() => alElegir(credencialDePrueba(correo, nombre))}
              className="group flex w-full items-center gap-3 rounded-[1.15rem] bg-fondo p-2.5 pr-4 text-left ring-1 ring-linea transition-[box-shadow,scale,background-color] duration-300 ease-suave hover:bg-superficie hover:shadow-suave active:scale-[0.99] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-acento"
            >
              <Avatar nombre={nombre} className="size-10 text-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-apoyo font-semibold text-tinta">
                  Entrar como {nombre}
                </span>
                <span className="block truncate text-nota text-tinta-suave">{correo}</span>
              </span>
              <IconoSiguiente className="size-4 shrink-0 text-tinta-suave transition-transform duration-300 ease-liquido group-hover:translate-x-0.5" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-menudo leading-relaxed text-tinta-suave">
        Este entorno no tiene Google configurado: las cuentas son ficticias y solo sirven para
        probar.
      </p>
    </section>
  );
}
