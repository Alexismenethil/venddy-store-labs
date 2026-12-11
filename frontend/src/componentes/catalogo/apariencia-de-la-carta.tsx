'use client';

import { useCallback, useEffect, useState } from 'react';
import { MuestraDeCarta } from '@/app/guia-visual/muestra-de-carta';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { Personalizador, type Previsualizar } from '@/componentes/tema/personalizador';
import { consultarPaletas, type Paleta, previsualizarTema, type SeccionDeCarta } from '@/lib/api';
import {
  type CatalogoAdministrado,
  guardarTema,
  retirarFoto,
  subirFoto,
} from '@/lib/api-de-catalogo';
import { PlatoDePortada } from './plato-de-portada';
import { RecortadorDeFoto } from './recortador-de-foto';
import { type EjecutarCatalogo, useCatalogo } from './use-catalogo';

export function AparienciaDeLaCarta({
  catalogo,
  operar,
  cargar: recargar,
}: {
  catalogo: CatalogoAdministrado;
  operar: EjecutarCatalogo;
  cargar: () => Promise<unknown>;
}) {
  const [paletas, setPaletas] = useState<Paleta[] | null>(null);
  const [apariencia, setApariencia] = useState(catalogo.apariencia);
  const [fallo, setFallo] = useState('');
  const cargar = useCallback(async () => {
    setFallo('');
    try {
      setPaletas(await consultarPaletas());
    } catch (e) {
      setFallo(mensajeDelPersonal(e));
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const guardar: Previsualizar = useCallback(
    async (preferencias) => {
      try {
        const siguiente = await operar((sub, token) => guardarTema(sub, token, preferencias));
        setApariencia(siguiente);
        void recargar();
        return siguiente;
      } catch (e) {
        throw new Error(mensajeDelPersonal(e));
      }
    },
    [operar, recargar],
  );
  const inicial = paletas?.find(({ id }) => id === apariencia.tema.paleta);

  if (!paletas || !inicial)
    return fallo ? (
      <p role="alert">
        {fallo}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            void cargar();
          }}
        >
          Reintentar
        </button>
      </p>
    ) : (
      <p role="status" className="text-tinta-suave">
        Cargando apariencia…
      </p>
    );

  return (
    <Personalizador
      paletas={paletas}
      inicial={{ ...inicial, tema: apariencia.tema }}
      previsualizar={previsualizarTema}
      preferencias={{
        ...apariencia.tema,
        tipografia: apariencia.tema.tipografia.id,
        colores: {
          fondo: apariencia.preferencias.colores?.fondo ?? inicial.tema.colores.fondo,
          marca: apariencia.preferencias.colores?.marca ?? inicial.tema.colores.marca,
          acento: apariencia.preferencias.colores?.acento ?? inicial.tema.colores.acento,
        },
      }}
      guardar={guardar}
      foto={apariencia.fotoDeFondo}
      muestra={<MuestraDeCarta secciones={muestraDe(catalogo)} />}
      campoDeFoto={
        <RecortadorDeFoto
          foto={apariencia.fotoDeFondo}
          tipo="fondo"
          guardar={async (bytes) => {
            const { foto } = await operar((sub, token) =>
              subirFoto(sub, token, 'tema/foto-de-fondo', bytes),
            );
            setApariencia((actual) => ({ ...actual, fotoDeFondo: foto }));
            void recargar();
          }}
          retirar={async () => {
            await operar((sub, token) => retirarFoto(sub, token, 'tema/foto-de-fondo'));
            setApariencia((actual) => ({ ...actual, fotoDeFondo: null }));
            void recargar();
          }}
        />
      }
    />
  );
}

function muestraDe(catalogo: CatalogoAdministrado): SeccionDeCarta[] {
  return catalogo.secciones
    .filter(({ visible }) => visible)
    .map((seccion) => ({
      id: seccion.id,
      nombre: seccion.nombre,
      productos: seccion.productos
        .filter(({ visible }) => visible)
        .slice(0, 4)
        .map((producto) => {
          const precios = producto.tamanos
            .filter(({ disponible }) => disponible)
            .map(({ precioCentimos }) => precioCentimos);
          return {
            ...producto,
            desdeCentimos: precios.length ? Math.min(...precios) : null,
            sabores: catalogo.sabores.filter(({ id }) => producto.saborIds.includes(id)),
            toppings: producto.toppings.flatMap(({ id, incluido }) => {
              const opcion = catalogo.toppings.find((item) => item.id === id);
              return opcion ? [{ ...opcion, incluido }] : [];
            }),
          };
        }),
    }))
    .filter(({ productos }) => productos.length > 0);
}

export function DisenoDelNegocio() {
  const { datos, aviso, cargar, operar } = useCatalogo();

  return (
    <section aria-labelledby="titulo-diseno" className="grid gap-5">
      <h2 id="titulo-diseno" className="font-display text-4xl tracking-tight sm:text-5xl">
        Diseño
      </h2>
      {datos ? (
        <>
          <PlatoDePortada catalogo={datos} operar={operar} />
          <AparienciaDeLaCarta catalogo={datos} operar={operar} cargar={cargar} />
        </>
      ) : (
        <p role="status" className="text-tinta-suave">
          {aviso || 'Cargando apariencia…'}
        </p>
      )}
    </section>
  );
}
