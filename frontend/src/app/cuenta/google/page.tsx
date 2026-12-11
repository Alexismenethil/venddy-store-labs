import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VentanaDeGoogle } from './ventana-de-google';

export const metadata: Metadata = {
  title: 'Continuar con Google',
  robots: { index: false, follow: false },
};

export default function PaginaDeGoogle() {
  return (
    <main className="resplandor mx-auto grid min-h-dvh max-w-sm content-center px-6 py-12 text-center">
      <p className="rotulo text-marca-texto">Venddy Store</p>
      <h1 className="mt-3 font-display text-4xl leading-tight">Tu cuenta</h1>
      <span aria-hidden="true" className="filete mx-auto mt-6 w-40" />
      <p className="mt-6 text-apoyo text-tinta-suave">
        El negocio recibe tu nombre, tu correo y tu foto. Nunca tu contraseña.{' '}
        <a
          href="/privacidad"
          target="_blank"
          className="underline underline-offset-4"
          rel="noopener"
        >
          Privacidad
        </a>
      </p>
      <div className="mt-7">
        <Suspense>
          <VentanaDeGoogle />
        </Suspense>
      </div>
    </main>
  );
}
