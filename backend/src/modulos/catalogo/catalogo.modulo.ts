import { Router } from 'express';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import {
  type BuscadorDeNegocios,
  ConsultarCartaCasoUso,
} from './aplicacion/consultar-carta.caso-uso';
import { ConsultarPaletasCasoUso } from './aplicacion/consultar-paletas.caso-uso';
import { PrevisualizarTemaCasoUso } from './aplicacion/previsualizar-tema.caso-uso';
import { CartaEnCache } from './infraestructura/carta-en-cache';
import { ConsultaDeOfertaPrisma } from './infraestructura/consulta-de-oferta.prisma';
import { ConsultaDeSeccionesPrisma } from './infraestructura/consulta-de-secciones.prisma';
import { RepositorioDeCartaPrisma } from './infraestructura/repositorio-de-carta.prisma';
import { rutasDeCarta } from './presentacion/carta.rutas';
import { rutasDeTemas } from './presentacion/temas.rutas';

export interface DependenciasDeCatalogo {
  prisma: ClientePrisma;
  buscarNegocio: BuscadorDeNegocios;
  cartaTtlMs: number;
}

export function crearModuloCatalogo({ prisma, buscarNegocio, cartaTtlMs }: DependenciasDeCatalogo) {
  const cartas = new CartaEnCache(new RepositorioDeCartaPrisma(prisma), { ttlMs: cartaTtlMs });
  return {
    oferta: new ConsultaDeOfertaPrisma(),
    secciones: new ConsultaDeSeccionesPrisma(),
    rutas: Router().use(
      rutasDeTemas(new ConsultarPaletasCasoUso(), new PrevisualizarTemaCasoUso()),
      rutasDeCarta(new ConsultarCartaCasoUso(buscarNegocio, cartas)),
    ),
    invalidarCarta: (negocioId: string) => cartas.invalidar(negocioId),
  };
}
