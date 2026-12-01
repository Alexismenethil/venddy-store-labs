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
    <header className="mb-bloque flex items-end gap-4 sm:gap-5">
      <span
        aria-hidden="true"
        className="shrink-0 font-display text-[2rem] italic leading-none text-tinta-suave lining-nums tabular-nums sm:text-[2.75rem]"
      >
        {String(numero).padStart(2, '0')}
      </span>
      <div className="min-w-0 flex-1 border-b border-linea pb-4 sm:flex sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="rotulo text-marca-texto">Selección de la casa</p>
          <Titulo
            id={id}
            className="mt-1.5 font-display text-[2.15rem] leading-none text-tinta sm:text-5xl"
          >
            {nombre}
          </Titulo>
        </div>
        <p className="mt-2.5 shrink-0 text-menudo font-bold uppercase tracking-[0.13em] text-tinta-suave sm:mt-0">
          {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
        </p>
      </div>
    </header>
  );
}
