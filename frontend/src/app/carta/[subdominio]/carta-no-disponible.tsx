export function CartaNoDisponible({ alReintentar }: { alReintentar?: () => void }) {
  const estilo = 'mt-5 min-h-11 rounded-full bg-marca px-6 py-2 font-semibold text-sobre-marca';

  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center px-6 py-12 text-center">
      <h1 className="font-display text-4xl">No pudimos cargar la carta</h1>
      <p className="mt-3 text-tinta-suave">Inténtalo de nuevo en unos instantes.</p>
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
