'use client';

import { encode } from 'uqr';
import type { MesaConToken } from '@/lib/api';
import { rutaDeCartaDelNegocio } from '@/lib/subdominio';
import { botonMarca, botonSimple } from './estilos';
import { HojaDelPersonal } from './hoja-del-personal';
import { useSesionDelPersonal } from './sesion-del-personal';

export function CodigoQr({
  mesa,
  nombre,
  alCerrar,
}: {
  mesa: MesaConToken;
  nombre: string;
  alCerrar: () => void;
}) {
  const { subdominio } = useSesionDelPersonal();
  const url = new URL(rutaDeCartaDelNegocio(subdominio), window.location.origin);
  url.hash = `mesa=${mesa.token}`;
  const { data, size } = encode(url.href, { border: 4 });
  const puntos = data
    .flatMap((fila, y) => fila.flatMap((activo, x) => (activo ? [`M${x} ${y}h1v1H${x}z`] : [])))
    .join('');

  return (
    <HojaDelPersonal titulo="Código QR de la mesa" alCerrar={alCerrar} clase="qr-de-mesa">
      <div className="tarjeta-qr mx-auto max-w-sm rounded-3xl border border-linea bg-fondo p-5 text-center">
        <p className="rotulo text-marca-texto">{nombre}</p>
        <h3 className="mt-2 font-display text-4xl">{mesa.nombre}</h3>
        <svg
          className="mx-auto my-4 size-56 max-w-full rounded-xl bg-luz text-noche"
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-labelledby="qr-de-mesa-titulo"
          shapeRendering="crispEdges"
        >
          <title id="qr-de-mesa-titulo">Código QR de {mesa.nombre}</title>
          <path fill="currentColor" d={puntos} />
        </svg>
        <p className="text-apoyo text-tinta-suave">
          Escanea el código para abrir la carta de esta mesa.
        </p>
      </div>
      <p className="mt-4 text-apoyo text-tinta-suave">
        Imprime el código antes de cerrar. Para volver a mostrarlo, genera uno nuevo.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={url.href} target="_blank" rel="noreferrer" className={botonMarca}>
          Abrir la carta de esta mesa
        </a>
        <button type="button" onClick={() => window.print()} className={botonSimple}>
          Imprimir
        </button>
      </div>
    </HojaDelPersonal>
  );
}
