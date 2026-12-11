import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacidad',
  description: 'Qué datos guarda Venddy Store cuando entras con Google y para qué los usa.',
};

const PUNTOS = [
  [
    'Qué recibimos',
    'Al continuar con Google, Venddy recibe tu nombre, tu correo y tu foto de perfil. Nunca recibe tu contraseña.',
  ],
  [
    'Para qué',
    'Para poner tu nombre en cada pedido y mostrarte tus pedidos de ese negocio en tus próximas visitas.',
  ],
  [
    'Con quién',
    'Solo el negocio donde pides ve tu nombre, tu correo y tus pedidos. No vendemos ni compartimos tus datos con terceros.',
  ],
  [
    'Tu control',
    'Puedes cerrar tu sesión desde la carta y pedir que borremos tu cuenta al negocio o a Venddy Store.',
  ],
];

export default function Privacidad() {
  return (
    <main className="resplandor mx-auto max-w-2xl px-6 py-16 sm:py-24">
      <p className="rotulo text-marca-texto">Venddy Store</p>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Privacidad</h1>
      <span aria-hidden="true" className="filete mt-6 block w-40" />
      <dl className="mt-10 space-y-8">
        {PUNTOS.map(([titulo, detalle]) => (
          <div key={titulo}>
            <dt className="font-display text-2xl">{titulo}</dt>
            <dd className="mt-2 text-tinta-suave">{detalle}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
