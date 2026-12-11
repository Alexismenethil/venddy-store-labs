import { Router } from 'express';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import { AdministrarCatalogo } from './aplicacion/administracion-del-catalogo';
import { CartaInicial } from './aplicacion/carta-inicial';
import {
  type BuscadorDeNegocios,
  ConsultarCartaCasoUso,
} from './aplicacion/consultar-carta.caso-uso';
import { ConsultarPaletasCasoUso } from './aplicacion/consultar-paletas.caso-uso';
import type { ConsultaDeExistencias } from './aplicacion/existencias-del-catalogo';
import { GuardarFoto } from './aplicacion/guardar-foto';
import { PrevisualizarTemaCasoUso } from './aplicacion/previsualizar-tema.caso-uso';
import { AlmacenDeFotosEnDisco, RUTA_DE_FOTO } from './infraestructura/almacen-de-fotos.disco';
import { CartaEnCache } from './infraestructura/carta-en-cache';
import { ConsultaDeOfertaPrisma } from './infraestructura/consulta-de-oferta.prisma';
import { ConsultaDeSeccionesPrisma } from './infraestructura/consulta-de-secciones.prisma';
import { ProcesadorDeFotosSharp } from './infraestructura/procesador-de-fotos.sharp';
import { RepositorioDeCartaPrisma } from './infraestructura/repositorio-de-carta.prisma';
import { RepositorioDeCatalogoPrisma } from './infraestructura/repositorio-de-catalogo.prisma';
import { rutasDeCarta } from './presentacion/carta.rutas';
import { type ProteccionDeCatalogo, rutasDeCatalogo } from './presentacion/catalogo.rutas';
import { rutasDeFotos, servirFotos } from './presentacion/fotos.rutas';
import { rutasDeTemas } from './presentacion/temas.rutas';

export interface DependenciasDeCatalogo {
  prisma: ClientePrisma;
  buscarNegocio: BuscadorDeNegocios;
  cartaTtlMs: number;
  existencias: ConsultaDeExistencias;
  proteccion: ProteccionDeCatalogo;
  directorioDeFotos: string;
  urlPublicaDeFotos: string;
}

export function crearModuloCatalogo({
  prisma,
  buscarNegocio,
  cartaTtlMs,
  existencias,
  proteccion,
  directorioDeFotos,
  urlPublicaDeFotos,
}: DependenciasDeCatalogo) {
  const cartas = new CartaEnCache(new RepositorioDeCartaPrisma(prisma, existencias), {
    ttlMs: cartaTtlMs,
  });
  const invalidarCarta = (id: string) => cartas.invalidar(id);
  const repositorio = new RepositorioDeCatalogoPrisma(existencias);
  const admin = new AdministrarCatalogo(
    new UnidadDeTrabajoPrisma(prisma),
    new UnidadDeTrabajoPrisma(prisma, true),
    repositorio,
    invalidarCarta,
  );
  const guardarFoto = new GuardarFoto(
    admin,
    new ProcesadorDeFotosSharp(),
    new AlmacenDeFotosEnDisco(directorioDeFotos, urlPublicaDeFotos),
  );
  return {
    archivos: servirFotos(directorioDeFotos, RUTA_DE_FOTO),
    oferta: new ConsultaDeOfertaPrisma(),
    secciones: new ConsultaDeSeccionesPrisma(),
    rutas: Router().use(
      rutasDeCatalogo(admin, proteccion),
      rutasDeFotos(admin, guardarFoto, proteccion),
      rutasDeTemas(new ConsultarPaletasCasoUso(), new PrevisualizarTemaCasoUso()),
      rutasDeCarta(new ConsultarCartaCasoUso(buscarNegocio, cartas)),
    ),
    invalidarCarta,
    cartaInicial: new CartaInicial(repositorio),
  };
}
