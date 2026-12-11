'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { BotonDeGoogle } from '@/componentes/cuenta/boton-de-google';
import { botonMarca, botonSimple, panel } from '@/componentes/personal/estilos';
import { ErrorDeLaApi } from '@/lib/api';
import { credencialDePrueba } from '@/lib/api-de-clientes';
import { type AccesoDePlataforma, consultarAccesoDePlataforma } from '@/lib/api-de-plataforma';
import { useSesionDePlataforma } from './sesion-de-plataforma';

const CORREO_DE_PRUEBA = 'lucia@venddy.test';
const NOMBRE_DE_PRUEBA = 'Lucía Paredes';

function FormularioDeIngreso() {
  const { entrar } = useSesionDePlataforma();
  const [acceso, setAcceso] = useState<AccesoDePlataforma>();
  const [errorDeAcceso, setErrorDeAcceso] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (acceso || errorDeAcceso) return;
    let visible = true;
    consultarAccesoDePlataforma()
      .then((acceso) => {
        if (visible) setAcceso(acceso);
      })
      .catch(() => {
        if (visible) setErrorDeAcceso(true);
      });
    return () => {
      visible = false;
    };
  }, [acceso, errorDeAcceso]);

  async function ingresar(credencial: string) {
    if (pendiente) return;
    setPendiente(true);
    setMensaje('');
    try {
      await entrar(credencial);
    } catch (error) {
      setMensaje(
        error instanceof ErrorDeLaApi && error.estado === 403
          ? 'Tu cuenta no tiene acceso a la plataforma'
          : 'No pudimos iniciar tu sesión. Intenta de nuevo.',
      );
    } finally {
      setPendiente(false);
    }
  }

  if (errorDeAcceso) {
    return (
      <>
        <p role="alert">No pudimos consultar el acceso a la plataforma.</p>
        <button
          className={botonSimple}
          type="button"
          onClick={() => {
            setErrorDeAcceso(false);
          }}
        >
          Reintentar
        </button>
      </>
    );
  }
  if (!acceso) return <p role="status">Consultando el acceso…</p>;
  if (!acceso.proveedor) return <p>El acceso a la plataforma no está disponible.</p>;

  return (
    <div className="grid gap-4" aria-busy={pendiente}>
      {acceso.proveedor === 'google' ? (
        <BotonDeGoogle
          clienteId={acceso.clienteId}
          alRecibir={(credencial) => void ingresar(credencial)}
        />
      ) : (
        <button
          className={botonMarca}
          type="button"
          disabled={pendiente}
          onClick={() => void ingresar(credencialDePrueba(CORREO_DE_PRUEBA, NOMBRE_DE_PRUEBA))}
        >
          Entrar como {NOMBRE_DE_PRUEBA}
        </button>
      )}
      {mensaje && (
        <p role="alert" className="text-marca-texto">
          {mensaje}
        </p>
      )}
    </div>
  );
}

export function IngresoDePlataforma({ children }: { children: ReactNode }) {
  const { estado, restaurar } = useSesionDePlataforma();
  if (estado.fase === 'panel') return children;

  return (
    <main className="resplandor grid min-h-dvh place-items-center px-margen py-12">
      <div className={`${panel} grid w-full max-w-md gap-5 px-6 py-9 text-center sm:p-10`}>
        <p className="rotulo text-marca-texto">Venddy Store · Plataforma</p>
        <h1 className="font-display text-4xl">Ingresa a la plataforma</h1>
        <span className="filete mx-auto w-28" aria-hidden="true" />
        {estado.fase === 'restaurando' && <p role="status">Comprobando tu sesión…</p>}
        {estado.fase === 'sin-conexion' && (
          <>
            <p role="alert">No pudimos comprobar tu sesión.</p>
            <button type="button" className={botonSimple} onClick={() => void restaurar()}>
              Reintentar
            </button>
          </>
        )}
        {estado.fase === 'ingreso' && <FormularioDeIngreso />}
      </div>
    </main>
  );
}
