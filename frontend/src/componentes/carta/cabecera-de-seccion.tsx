export function CabeceraDeSeccion({
  id,
  nombre,
  numero,
  cantidad,
  nivel = 2,
}: {
  id: string;
  nombre: string;
  numero: number;
  cantidad: number;
  nivel?: 2 | 3;
}) {
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  return (
    <header className="mb-8 flex items-end gap-4 border-b border-linea pb-4">
      <span
        aria-hidden="true"
        className="font-display text-4xl italic leading-none text-tinta-suave"
      >
        {String(numero).padStart(2, '0')}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marca-texto">
          Selección de la casa
        </p>
        <Titulo id={id} className="mt-1 font-display text-3xl leading-none text-tinta sm:text-4xl">
          {nombre}
        </Titulo>
      </div>
      <p className="shrink-0 text-right text-xs font-semibold text-tinta-suave">
        {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
      </p>
    </header>
  );
}
