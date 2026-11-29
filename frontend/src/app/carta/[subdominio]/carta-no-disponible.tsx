export function CartaNoDisponible({ alReintentar }: { alReintentar?: () => void }) {
  const estilo =
    'mt-7 inline-flex h-13 items-center rounded-[1.2rem] bg-marca px-8 text-nota font-bold uppercase tracking-[0.08em] text-sobre-marca shadow-media transition-[scale] duration-300 ease-liquido active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento';

  return (
    <main className="resplandor mx-auto grid min-h-dvh max-w-lg content-center justify-items-center px-6 py-12 text-center">
      <p className="rotulo text-marca-texto">Un momento</p>
      <h1 className="mt-3 font-display text-4xl leading-tight">No pudimos cargar la carta</h1>
      <span aria-hidden="true" className="filete mt-6 w-40" />
      <p className="mt-6 text-tinta-suave">Inténtalo de nuevo en unos instantes.</p>
      {alReintentar ? (
        <button type="button" onClick={alReintentar} className={estilo}>
          Reintentar
        </button>
      ) : (
        <form method="get">
          <button type="submit" className={estilo}>
            Reintentar
          </button>
        </form>
      )}
    </main>
  );
}
