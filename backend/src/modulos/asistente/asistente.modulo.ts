import type { Logger } from 'pino';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { Asistente } from './aplicacion/asistente';
import type { ModeloDeLenguaje } from './aplicacion/puertos';
import type { PaletaParaIa } from './dominio/propuesta';
import { ModeloGemini } from './infraestructura/gemini';
import { ModeloDeDemostracion } from './infraestructura/modelo-de-demostracion';
import { RepositorioDeConsumoPrisma } from './infraestructura/repositorio-de-consumo.prisma';

export const MODELO_POR_DEFECTO = 'gemini-3.8-flash';

export function modeloDeLenguaje(opciones: {
  geminiClave?: string;
  geminiModelo?: string;
  iaDeDemostracion?: boolean;
}): ModeloDeLenguaje | null {
  if (opciones.geminiClave) {
    return new ModeloGemini(opciones.geminiClave, opciones.geminiModelo ?? MODELO_POR_DEFECTO);
  }
  return opciones.iaDeDemostracion ? new ModeloDeDemostracion() : null;
}

export function crearModuloAsistente(dependencias: {
  prisma: ClientePrisma;
  bitacora: Logger;
  modelo: ModeloDeLenguaje | null;
  paletas: readonly PaletaParaIa[];
}) {
  const { prisma, bitacora, modelo, paletas } = dependencias;
  return new Asistente({
    modelo,
    paletas,
    consumo: new RepositorioDeConsumoPrisma(prisma),
    registrar: (datos, mensaje) => bitacora.info(datos, mensaje),
  });
}
