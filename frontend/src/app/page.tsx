import Link from 'next/link';

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
        Venddy Store
      </p>
      <h1 className="font-display text-5xl text-balance sm:text-6xl">
        La carta de tu negocio, lista para el código QR.
      </h1>
      <p className="max-w-xl text-lg text-tinta-suave">
        Carta QR, pedidos, cocina y caja para negocios de comida.
      </p>
      <Link
        href="/guia-visual"
        className="inline-flex min-h-11 w-fit items-center rounded-full bg-marca px-6 font-semibold text-sobre-marca focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        Ver la guía visual
      </Link>
    </main>
  );
}
