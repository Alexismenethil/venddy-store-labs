'use client';

import { botonMarca } from './estilos';
import { IngresoConPin } from './ingreso-con-pin';
import { PanelDelPersonal } from './panel-del-personal';
import { SesionDelPersonal, useSesionDelPersonal } from './sesion-del-personal';

export function EspacioDelPersonal({ subdominio, nombre }: { subdominio: string; nombre: string }) {
  return (
    <SesionDelPersonal subdominio={subdominio}>
      <Contenido nombre={nombre} />
    </SesionDelPersonal>
  );
}

function Contenido({ nombre }: { nombre: string }) {
  const { estado, restaurar } = useSesionDelPersonal();
  if (estado.fase === 'ingreso') return <IngresoConPin nombre={nombre} />;
  if (estado.fase === 'panel')
    return <PanelDelPersonal nombre={nombre} persona={estado.sesion.persona} />;
  return (
    <main className="grid min-h-dvh place-content-center px-margen text-center">
      <h1 className="font-display text-4xl">{nombre}</h1>
      {estado.fase === 'sin-conexion' ? (
        <>
          <p role="status" className="my-4 text-tinta-suave">
            No pudimos comprobar tu sesión. Revisa la conexión.
          </p>
          <button
            type="button"
            className={botonMarca}
            onClick={() => {
              void restaurar();
            }}
          >
            Reintentar
          </button>
        </>
      ) : (
        <p role="status" className="mt-3 text-tinta-suave">
          Comprobando sesión…
        </p>
      )}
    </main>
  );
}
