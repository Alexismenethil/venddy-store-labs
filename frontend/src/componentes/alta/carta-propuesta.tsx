'use client';

import { useEffect, useState } from 'react';
import { MuestraDeCarta } from '@/app/guia-visual/muestra-de-carta';
import { TemaDeCarta } from '@/componentes/tema/tema-de-carta';
import { consultarPaletas, type Paleta, type SeccionDeCarta } from '@/lib/api';
import type { PropuestaDeNegocio } from '@/lib/api-de-plataforma';

function seccionesDe({ secciones }: PropuestaDeNegocio): SeccionDeCarta[] {
  return secciones.map((seccion, indice) => ({
    id: `seccion-${indice}`,
    nombre: seccion.nombre,
    productos: seccion.productos.map((producto, posicion) => ({
      id: `producto-${indice}-${posicion}`,
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? null,
      foto: null,
      disponible: true,
      desdeCentimos: Math.min(...producto.tamanos.map(({ precioCentimos }) => precioCentimos)),
      tamanos: producto.tamanos.map((tamano, orden) => ({
        id: `tamano-${indice}-${posicion}-${orden}`,
        ...tamano,
        saboresMaximos: 0,
        disponible: true,
      })),
      sabores: [],
      toppings: [],
    })),
  }));
}

export function CartaPropuesta({ propuesta }: { propuesta: PropuestaDeNegocio }) {
  const [paletas, setPaletas] = useState<Paleta[]>();

  useEffect(() => {
    let visible = true;
    consultarPaletas().then(
      (lista) => visible && setPaletas(lista),
      () => visible && setPaletas([]),
    );
    return () => {
      visible = false;
    };
  }, []);

  const paleta = paletas?.find(({ id }) => id === propuesta.paleta) ?? paletas?.[0];
  if (!paleta) return <div aria-hidden="true" className="alta-carta alta-carta-vacia" />;

  return (
    <figure className="grid gap-3">
      <div className="alta-carta">
        <TemaDeCarta tema={paleta.tema} className="max-h-[34rem] overflow-hidden p-5 sm:p-7">
          <p className="font-display text-3xl leading-tight sm:text-4xl">{propuesta.nombre}</p>
          <MuestraDeCarta secciones={seccionesDe(propuesta)} className="mt-6" />
        </TemaDeCarta>
      </div>
      <figcaption className="alta-nota text-center">
        Paleta {paleta.nombre}. Podrás cambiar fotos, precios y colores en tu panel.
      </figcaption>
    </figure>
  );
}
