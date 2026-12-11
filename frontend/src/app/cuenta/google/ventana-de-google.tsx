'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MENSAJE_DE_GOOGLE } from '@/componentes/cuenta/acceso-con-google';
import { BotonDeGoogle } from '@/componentes/cuenta/boton-de-google';
import { type AccesoDeClientes, consultarAccesoDeClientes } from '@/lib/api-de-clientes';
import { esSubdominioDeNegocio } from '@/lib/subdominio';

const ESTADO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function origenDeLaCarta(
  negocio: string,
  origen: string,
  { protocol, host, origin }: { protocol: string; host: string; origin: string },
): string | undefined {
  if (!esSubdominioDeNegocio(negocio)) return undefined;
  const permitidos = [origin, `${protocol}//${negocio}.${host.replace(/^www\./, '')}`];
  return permitidos.includes(origen) ? origen : undefined;
}

export function VentanaDeGoogle() {
  const parametros = useSearchParams();
  const negocio = parametros.get('negocio') ?? '';
  const estado = parametros.get('estado') ?? '';
  const [destino, setDestino] = useState<string>();
  const [acceso, setAcceso] = useState<AccesoDeClientes>();

  useEffect(() => {
    const origen = origenDeLaCarta(negocio, parametros.get('origen') ?? '', window.location);
    const valido = origen && ESTADO.test(estado) && window.opener;
    setDestino(valido ? origen : '');
    if (!valido) return;
    let vivo = true;
    consultarAccesoDeClientes(negocio)
      .then((datos) => vivo && setAcceso(datos))
      .catch(() => vivo && setAcceso({ proveedor: null }));
    return () => {
      vivo = false;
    };
  }, [negocio, estado, parametros]);

  if (destino === '')
    return (
      <p role="alert" className="text-apoyo text-tinta-suave">
        Abre este acceso desde el botón de Google de la carta.
      </p>
    );
  if (!destino || !acceso)
    return (
      <p role="status" className="text-nota text-tinta-suave">
        Preparando el acceso con Google…
      </p>
    );
  if (acceso.proveedor !== 'google')
    return (
      <p role="alert" className="text-apoyo text-tinta-suave">
        Las cuentas con Google no están disponibles por ahora.
      </p>
    );
  return (
    <BotonDeGoogle
      clienteId={acceso.clienteId}
      alRecibir={(credencial) => {
        window.opener?.postMessage({ tipo: MENSAJE_DE_GOOGLE, credencial, estado }, destino);
        window.close();
      }}
    />
  );
}
