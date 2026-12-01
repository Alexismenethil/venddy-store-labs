'use client';

import { usePedido } from '@/componentes/pedido/pedido-de-la-pestana';
import { IconoUsuario } from '@/componentes/ui/iconos';
import { Avatar } from './avatar';
import { useCuenta } from './cuenta-del-cliente';

const EN_CURSO = new Set(['recibido', 'en_preparacion', 'listo']);

export function BotonDeLaCuenta() {
  const { sesion, abrirHoja } = useCuenta();
  const { pedidos } = usePedido();
  const enCurso = pedidos.some(({ estado }) => EN_CURSO.has(estado));
  const nombre = sesion?.cliente.nombre;

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={nombre ? `Tu cuenta: ${nombre}` : 'Tu cuenta'}
      onClick={(e) => abrirHoja(e.currentTarget)}
      className="cristal group relative grid size-11 place-items-center rounded-full text-tinta shadow-suave ring-1 ring-linea transition-[scale,box-shadow] duration-300 ease-liquido hover:shadow-media active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
    >
      {sesion ? (
        <Avatar
          nombre={sesion.cliente.nombre}
          foto={sesion.cliente.foto}
          className="size-9 text-lg ring-0"
        />
      ) : (
        <IconoUsuario className="size-5" />
      )}
      {enCurso && (
        <span
          aria-hidden="true"
          className="latido absolute top-0 right-0 size-3 rounded-full bg-acento ring-2 ring-superficie"
        />
      )}
    </button>
  );
}
