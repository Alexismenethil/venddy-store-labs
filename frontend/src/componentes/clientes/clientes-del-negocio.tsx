'use client';

import { type ComponentType, type SVGProps, useEffect, useState } from 'react';
import { Avatar } from '@/componentes/cuenta/avatar';
import { botonSimple } from '@/componentes/personal/estilos';
import {
  mensajeDelPersonal,
  useSesionDelPersonal,
} from '@/componentes/personal/sesion-del-personal';
import {
  IconoAnterior,
  IconoBuscar,
  IconoCorazon,
  IconoCorona,
  IconoSiguiente,
  IconoUsuario,
} from '@/componentes/ui/iconos';
import {
  type ClienteDelNegocio,
  type ClientesDelNegocio as Lista,
  listarClientes,
} from '@/lib/api-de-clientes';
import { unirClases } from '@/lib/clases';
import { soles } from '@/lib/montos';

const PAUSA_MS = 350;
const TAMANO = 20;
const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' });
const FECHA = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima',
  day: 'numeric',
  month: 'short',
});

export function ultimaVisita(iso: string | null, ahora = new Date()): string {
  if (!iso) return 'Sin pedidos';
  const dias = Math.round(
    (Date.parse(DIA.format(ahora)) - Date.parse(DIA.format(new Date(iso)))) / 86_400_000,
  );
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 30) return `Hace ${dias} días`;
  return FECHA.format(new Date(iso)).replace('.', '');
}

export function ClientesDelNegocio() {
  const { subdominio, ejecutar } = useSesionDelPersonal();
  const [general, setGeneral] = useState<Lista | null>(null);
  const [actual, setActual] = useState<Lista | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const buscar = busqueda.trim();
    let vivo = true;
    setCargando(true);
    const reloj = window.setTimeout(
      () => {
        ejecutar((token) => listarClientes(subdominio, token, { buscar, pagina, tamano: TAMANO }))
          .then((lista) => {
            if (!vivo) return;
            setError('');
            setActual(lista);
            setGeneral((previa) => (buscar && previa ? previa : lista));
          })
          .catch((e) => vivo && setError(mensajeDelPersonal(e)))
          .finally(() => vivo && setCargando(false));
      },
      buscar ? PAUSA_MS : 0,
    );
    return () => {
      vivo = false;
      window.clearTimeout(reloj);
    };
  }, [busqueda, pagina, ejecutar, subdominio]);

  const podio = general?.destacados;
  const lista = actual?.clientes;

  return (
    <section aria-labelledby="titulo-clientes" className="space-y-8">
      <header>
        <p className="rotulo text-marca-texto">Clientes y ventas</p>
        <h2 id="titulo-clientes" className="mt-1 font-display text-4xl tracking-tight sm:text-5xl">
          Clientes
        </h2>
        <p className="mt-2 max-w-2xl text-lectura text-tinta-suave">
          Quienes entran con su cuenta desde la carta: los que más vuelven y todos, del más reciente
          al más antiguo.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-2xl bg-acento/12 px-4 py-3 text-apoyo text-tinta">
          {error}
        </p>
      )}

      {!general && !error && (
        <div role="status" aria-label="Cargando clientes" className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-28 animate-pulse rounded-[1.5rem] bg-tinta/5" />
          ))}
        </div>
      )}

      {general && general.resumen.total === 0 && <SinClientes />}

      {general && general.resumen.total > 0 && (
        <>
          <dl className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <Cifra Icono={IconoUsuario} etiqueta="Con cuenta" valor={general.resumen.total} />
            <Cifra
              Icono={IconoCorazon}
              etiqueta="Nuevos · 30 días"
              valor={general.resumen.nuevos}
            />
            <Cifra Icono={IconoCorona} etiqueta="Frecuentes" valor={general.resumen.frecuentes} />
          </dl>

          {podio && podio.length > 0 && <Podio clientes={podio} />}

          <section aria-labelledby="todos-los-clientes" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 id="todos-los-clientes" className="font-display text-tema">
                Todos los clientes
              </h3>
              <label className="flex h-11 w-full items-center gap-2.5 rounded-full bg-superficie px-4 ring-1 ring-linea focus-within:ring-2 focus-within:ring-acento sm:w-72">
                <IconoBuscar className="size-4 shrink-0 text-tinta-suave" />
                <span className="sr-only">Buscar un cliente</span>
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setPagina(1);
                  }}
                  placeholder="Nombre o correo"
                  className="min-w-0 flex-1 bg-transparent text-apoyo text-tinta outline-none placeholder:text-tinta-suave/70"
                />
              </label>
            </div>
            <div
              aria-busy={cargando}
              className={cargando && lista ? 'opacity-55 transition-opacity' : 'transition-opacity'}
            >
              <ListaDeClientes clientes={lista ?? null} busqueda={busqueda.trim()} />
            </div>
            {actual && actual.pagina.paginas > 1 && (
              <nav
                aria-label="Páginas de clientes"
                className="flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  className={botonSimple}
                  disabled={pagina <= 1 || cargando}
                  onClick={() => setPagina((previa) => previa - 1)}
                >
                  <IconoAnterior className="size-4" />
                  Anterior
                </button>
                <p className="text-apoyo text-tinta-suave tabular-nums" aria-live="polite">
                  Página <strong className="text-tinta">{actual.pagina.numero}</strong> de{' '}
                  {actual.pagina.paginas} · {actual.pagina.total} clientes
                </p>
                <button
                  type="button"
                  className={botonSimple}
                  disabled={pagina >= actual.pagina.paginas || cargando}
                  onClick={() => setPagina((previa) => previa + 1)}
                >
                  Siguiente
                  <IconoSiguiente className="size-4" />
                </button>
              </nav>
            )}
          </section>
        </>
      )}
    </section>
  );
}

function Cifra({
  Icono,
  etiqueta,
  valor,
}: {
  Icono: ComponentType<SVGProps<SVGSVGElement>>;
  etiqueta: string;
  valor: number;
}) {
  return (
    <div className="rounded-[1.5rem] bg-superficie p-4 shadow-suave ring-1 ring-linea sm:p-5">
      <dt className="flex items-center gap-2 text-tinta-suave">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-marca/10 text-marca-texto">
          <Icono className="size-4" />
        </span>
        <span className="rotulo hidden sm:inline">{etiqueta}</span>
      </dt>
      <dd className="mt-3 font-display text-[2.25rem] leading-none lining-nums tabular-nums text-tinta">
        {valor}
        <span className="rotulo mt-2 block font-texto text-tinta-suave sm:hidden">{etiqueta}</span>
      </dd>
    </div>
  );
}

function Podio({ clientes }: { clientes: ClienteDelNegocio[] }) {
  return (
    <section aria-labelledby="los-que-mas-vuelven" className="space-y-4">
      <h3 id="los-que-mas-vuelven" className="font-display text-tema">
        Los que más vuelven <span className="text-apoyo text-tinta-suave">· últimos 30 días</span>
      </h3>
      <ol className="grid gap-3 md:grid-cols-3">
        {clientes.map((cliente, puesto) => {
          const primero = puesto === 0;
          return (
            <li
              key={cliente.id}
              className={unirClases(
                'relative overflow-hidden rounded-[1.6rem] p-5',
                primero
                  ? 'bg-marca text-sobre-marca shadow-media'
                  : 'bg-superficie text-tinta shadow-suave ring-1 ring-linea',
              )}
            >
              <span
                aria-hidden="true"
                className={unirClases(
                  'absolute top-2 right-4 font-display text-[3.5rem] italic leading-none',
                  primero ? 'text-sobre-marca/15' : 'text-tinta/8',
                )}
              >
                {String(puesto + 1).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-3 pr-14">
                <Avatar
                  nombre={cliente.nombre}
                  foto={cliente.foto}
                  invertido={primero}
                  className="size-12 text-xl"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-realce">{cliente.nombre}</p>
                  <p
                    className={unirClases(
                      'truncate text-nota',
                      primero ? 'text-sobre-marca/70' : 'text-tinta-suave',
                    )}
                  >
                    {cliente.correo}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-end justify-between gap-3">
                <p>
                  <span className="block font-display text-[2.25rem] leading-none lining-nums tabular-nums">
                    {cliente.pedidosRecientes}
                  </span>
                  <span
                    className={unirClases(
                      'mt-1 block text-nota',
                      primero ? 'text-sobre-marca/75' : 'text-tinta-suave',
                    )}
                  >
                    {cliente.pedidosRecientes === 1 ? 'pedido' : 'pedidos'} ·{' '}
                    {soles(cliente.gastoCentimos)}
                  </span>
                </p>
                {cliente.frecuente && <Frecuente invertido={primero} />}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Frecuente({ invertido = false }: { invertido?: boolean }) {
  return (
    <span
      className={unirClases(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-nota font-bold',
        invertido ? 'bg-sobre-marca/15 text-sobre-marca' : 'bg-marca/10 text-marca-texto',
      )}
    >
      <IconoCorona className="size-3.5" />
      Frecuente
    </span>
  );
}

function ListaDeClientes({
  clientes,
  busqueda,
}: {
  clientes: ClienteDelNegocio[] | null;
  busqueda: string;
}) {
  if (!clientes)
    return <p role="status" className="h-40 animate-pulse rounded-[1.5rem] bg-tinta/5" />;
  if (clientes.length === 0)
    return (
      <p className="rounded-[1.5rem] border border-dashed border-linea px-5 py-8 text-center text-apoyo text-tinta-suave">
        Nadie coincide con «{busqueda}».
      </p>
    );
  return (
    <ul
      aria-label="Clientes"
      className="divide-y divide-linea overflow-hidden rounded-[1.5rem] bg-superficie shadow-suave ring-1 ring-linea"
    >
      {clientes.map((cliente) => (
        <li
          key={cliente.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_8rem] sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <Avatar nombre={cliente.nombre} foto={cliente.foto} className="size-10 text-lg" />
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-apoyo font-semibold text-tinta">
                <span className="truncate">{cliente.nombre}</span>
                {cliente.frecuente && <Frecuente />}
              </p>
              <p className="truncate text-nota text-tinta-suave">{cliente.correo}</p>
            </div>
          </div>
          <p className="text-right text-apoyo text-tinta sm:text-left">
            <span className="font-semibold tabular-nums">{cliente.pedidos}</span>{' '}
            <span className="text-tinta-suave">{cliente.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
          </p>
          <p className="hidden text-apoyo font-semibold tabular-nums text-tinta sm:block">
            {soles(cliente.gastoCentimos)}
          </p>
          <p className="col-span-2 text-nota text-tinta-suave sm:col-span-1 sm:text-right sm:text-apoyo">
            <span className="sm:hidden">{soles(cliente.gastoCentimos)} · </span>
            {ultimaVisita(cliente.ultimoPedidoEn)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function SinClientes() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[1.75rem] bg-superficie px-6 py-12 text-center shadow-suave ring-1 ring-linea">
      <span
        aria-hidden="true"
        className="grid h-24 w-20 place-items-center rounded-t-full bg-marca/10 text-marca-texto"
      >
        <IconoCorazon className="size-8" />
      </span>
      <p className="font-display text-tema text-tinta">Todavía no hay clientes con cuenta</p>
      <p className="max-w-md text-apoyo text-tinta-suave">
        Los clientes aparecen aquí cuando entran con su cuenta desde la carta. El acceso está en el
        botón redondo de arriba a la derecha.
      </p>
    </div>
  );
}
