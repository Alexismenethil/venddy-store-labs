'use client';

import { type ComponentType, type SVGProps, useEffect, useId, useRef } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { MisPedidos } from '@/componentes/pedido/mis-pedidos';
import { usePedido } from '@/componentes/pedido/pedido-de-la-pestana';
import {
  IconoAviso,
  IconoCerrar,
  IconoRecibo,
  IconoReloj,
  IconoSalir,
  IconoUsuario,
} from '@/componentes/ui/iconos';
import { AccesoConGoogle } from './acceso-con-google';
import { Avatar } from './avatar';
import { useCuenta } from './cuenta-del-cliente';
import { CuentasDePrueba } from './cuentas-de-prueba';
import { PedidosDeLaCuenta } from './pedidos-de-la-cuenta';

const BENEFICIOS: [ComponentType<SVGProps<SVGSVGElement>>, string, string][] = [
  [IconoUsuario, 'Tu nombre en cada pedido', 'La cocina sabe a quién llamar.'],
  [IconoRecibo, 'Tus pedidos, siempre a mano', 'Los de hoy y los de otras visitas.'],
  [IconoReloj, 'Síguelos en vivo', 'De la cocina a tu mesa, paso a paso.'],
];

export function HojaDeLaCuenta({ negocio }: { negocio: string }) {
  const titulo = useId();
  const hoja = useRef<HTMLDialogElement>(null);
  const { sesion, cerrarHoja } = useCuenta();

  useEffect(() => {
    const dialogo = hoja.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={titulo}
      onCancel={(e) => {
        e.preventDefault();
        cerrarHoja();
      }}
      className="hoja fixed inset-x-0 top-auto bottom-0 m-0 max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-superficie text-tinta shadow-hoja backdrop:bg-noche/55 backdrop:backdrop-blur-[3px] sm:inset-0 sm:m-auto sm:max-h-[90dvh] sm:max-w-md sm:rounded-[1.75rem]"
    >
      <button
        type="button"
        onClick={cerrarHoja}
        aria-label="Cerrar tu cuenta"
        className="sticky top-4 z-10 float-right mt-4 mr-4 grid size-11 place-items-center rounded-full bg-superficie/80 text-tinta backdrop-blur transition-colors duration-200 hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
      >
        <IconoCerrar className="size-5" />
      </button>
      <div className="resplandor px-6 pt-10 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-8">
        {sesion ? (
          <Perfil titulo={titulo} negocio={negocio} />
        ) : (
          <Bienvenida titulo={titulo} negocio={negocio} />
        )}
      </div>
    </dialog>
  );
}

function Perfil({ titulo, negocio }: { titulo: string; negocio: string }) {
  const { sesion, salir } = useCuenta();
  if (!sesion) return null;
  const { cliente } = sesion;
  return (
    <>
      <header className="flex flex-col items-center text-center">
        <Avatar
          nombre={cliente.nombre}
          foto={cliente.foto}
          className="size-20 text-[2.25rem] shadow-media ring-4 ring-superficie"
        />
        <p className="rotulo mt-5 text-marca-texto">Tu cuenta en {negocio}</p>
        <h2 id={titulo} className="mt-2 font-display text-[2rem] leading-tight text-tinta">
          {cliente.nombre}
        </h2>
        <p className="mt-1 text-apoyo text-tinta-suave">{cliente.correo}</p>
        <span aria-hidden="true" className="filete mt-6 w-40" />
      </header>
      <section aria-labelledby="tus-pedidos" className="mt-7 space-y-3">
        <h3 id="tus-pedidos" className="rotulo text-marca-texto">
          Tus pedidos
        </h3>
        <PedidosDeLaCuenta />
      </section>
      <footer className="mt-8 flex flex-col items-center gap-3 text-center">
        <button
          type="button"
          onClick={() => {
            void salir();
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-apoyo font-semibold text-tinta ring-1 ring-linea transition-colors duration-200 hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
        >
          <IconoSalir className="size-4" />
          Cerrar sesión
        </button>
        <p className="max-w-[34ch] text-menudo leading-relaxed text-tinta-suave">
          Solo {negocio} ve tu nombre, tu correo y tus pedidos.
        </p>
      </footer>
    </>
  );
}

function Bienvenida({ titulo, negocio }: { titulo: string; negocio: string }) {
  const { subdominio, acceso, ingresando, aviso, ingresar } = useCuenta();
  const { pedidos } = usePedido();

  return (
    <>
      <header className="flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="grid h-24 w-20 place-items-center rounded-t-full bg-marca/10 font-display text-[2.5rem] italic text-marca-texto"
        >
          {inicial(negocio)}
        </span>
        <p className="rotulo mt-5 text-marca-texto">Tu cuenta en {negocio}</p>
        <h2 id={titulo} className="mt-2 font-display text-[2rem] leading-tight text-tinta">
          Pide como en casa
        </h2>
        <p className="mt-2 max-w-[32ch] text-apoyo text-tinta-suave">
          Entra una vez y {negocio} recordará tu nombre y tus pedidos.
        </p>
      </header>
      <ul className="mt-7 space-y-3.5">
        {BENEFICIOS.map(([Icono, nombre, detalle]) => (
          <li key={nombre} className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-marca/10 text-marca-texto"
            >
              <Icono className="size-[1.1rem]" />
            </span>
            <span>
              <span className="block text-apoyo font-semibold text-tinta">{nombre}</span>
              <span className="block text-nota text-tinta-suave">{detalle}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-7 space-y-3">
        {acceso?.proveedor === 'google' && (
          <AccesoConGoogle
            subdominio={subdominio}
            deshabilitado={ingresando}
            alRecibir={(c) => void ingresar(c)}
          />
        )}
        {acceso?.proveedor === 'local' && (
          <CuentasDePrueba deshabilitado={ingresando} alElegir={(c) => void ingresar(c)} />
        )}
        {acceso?.proveedor === null && (
          <p className="rounded-[1.1rem] bg-tinta/5 px-4 py-3 text-center text-apoyo text-tinta-suave">
            Las cuentas no están disponibles por ahora. Puedes pedir igual con tu nombre.
          </p>
        )}
        {ingresando && (
          <p role="status" className="text-center text-nota text-tinta-suave">
            Entrando…
          </p>
        )}
        {aviso && (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-[1.1rem] bg-acento/12 px-4 py-3 text-apoyo text-tinta"
          >
            <IconoAviso className="mt-px size-4 shrink-0 text-marca-texto" />
            {aviso}
          </p>
        )}
      </div>
      {pedidos.length > 0 && (
        <div className="mt-8">
          <MisPedidos pedidos={pedidos} titulo="Pedidos de este dispositivo" />
        </div>
      )}
      <p className="mt-7 text-center text-menudo leading-relaxed text-tinta-suave">
        Solo guardamos tu nombre, tu correo y tu foto para {negocio}.
      </p>
    </>
  );
}
