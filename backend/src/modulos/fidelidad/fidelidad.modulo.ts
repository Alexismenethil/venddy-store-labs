import {
  GeneradorDeTokensAleatorios,
  ResumidorSha256,
} from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { PedidosDeClientes } from '../pedidos';
import { ClientesDelNegocio } from './aplicacion/clientes-del-negocio.caso-uso';
import { CuentasDeClientes } from './aplicacion/cuentas-de-clientes.casos-de-uso';
import type { BuscadorDeNegocio, VerificadorDeIdentidad } from './aplicacion/puertos';
import {
  RepositorioDeClientesPrisma,
  RepositorioDeSesionesDeClientePrisma,
} from './infraestructura/repositorio-de-clientes.prisma';
import { VerificadorDeGoogle } from './infraestructura/verificador-de-google';
import { VerificadorLocal } from './infraestructura/verificador-local';
import { type ProteccionDeClientes, rutasDeClientes } from './presentacion/clientes.rutas';

interface Dependencias {
  prisma: ClientePrisma;
  negocios: BuscadorDeNegocio;
  pedidos: PedidosDeClientes;
  verificador: VerificadorDeIdentidad | null;
  proteccion: ProteccionDeClientes;
}

export function verificadorDeClientes(opciones: {
  googleClientId?: string;
  cuentasLocales?: boolean;
}): VerificadorDeIdentidad | null {
  if (opciones.googleClientId) return new VerificadorDeGoogle(opciones.googleClientId);
  return opciones.cuentasLocales ? new VerificadorLocal() : null;
}

export function crearModuloFidelidad({
  prisma,
  negocios,
  pedidos,
  verificador,
  proteccion,
}: Dependencias) {
  const clientes = new RepositorioDeClientesPrisma();
  const cuentas = new CuentasDeClientes({
    negocios,
    trabajo: new UnidadDeTrabajoPrisma(prisma),
    clientes,
    sesiones: new RepositorioDeSesionesDeClientePrisma(),
    verificador,
    resumidor: new ResumidorSha256(),
    tokens: new GeneradorDeTokensAleatorios(),
    pedidos,
  });
  const lista = new ClientesDelNegocio(new UnidadDeTrabajoPrisma(prisma, true), clientes, pedidos);
  return {
    rutas: rutasDeClientes(cuentas, lista, proteccion),
    identificacion: {
      identificar: (negocioId: string, token: string) => cuentas.identificar(negocioId, token),
    },
  };
}
