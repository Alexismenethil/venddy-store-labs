import type { GeneradorDeTokens, Resumidor } from '../../../compartido/aplicacion/credenciales';
import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { PedidosDeClientes } from '../../pedidos';
import {
  credencialNoValida,
  cuentasNoDisponibles,
  negocioNoEncontrado,
  sesionDeClienteNoValida,
  venceSesionDeCliente,
} from '../dominio/cliente';
import type {
  BuscadorDeNegocio,
  RepositorioDeClientes,
  RepositorioDeSesionesDeCliente,
  VerificadorDeIdentidad,
} from './puertos';

interface Dependencias {
  negocios: BuscadorDeNegocio;
  trabajo: UnidadDeTrabajo;
  clientes: RepositorioDeClientes;
  sesiones: RepositorioDeSesionesDeCliente;
  verificador: VerificadorDeIdentidad | null;
  resumidor: Resumidor;
  tokens: GeneradorDeTokens;
  pedidos: PedidosDeClientes;
}

const PEDIDOS_DEL_HISTORIAL = 20;

export class CuentasDeClientes {
  constructor(private readonly deps: Dependencias) {}

  async acceso(subdominio: string) {
    await this.negocio(subdominio);
    const { verificador } = this.deps;
    if (!verificador) return { proveedor: null };
    return verificador.proveedor === 'google'
      ? { proveedor: 'google' as const, clienteId: verificador.clienteId }
      : { proveedor: 'local' as const };
  }

  async ingresar(subdominio: string, credencial: string) {
    const { verificador, trabajo, clientes, sesiones, tokens, resumidor } = this.deps;
    const negocio = await this.negocio(subdominio);
    if (!verificador) throw cuentasNoDisponibles();
    const identidad = await verificador.verificar(credencial);
    if (!identidad) throw credencialNoValida();

    const token = tokens.generar();
    const venceEn = venceSesionDeCliente(new Date());
    const cliente = await trabajo.ejecutar(negocio.id, async (tx) => {
      const guardado = await clientes.guardar(tx, negocio.id, identidad);
      await sesiones.crear(tx, negocio.id, guardado.id, resumidor.resumir(token), venceEn);
      return guardado;
    });
    return { token, venceEn: venceEn.toISOString(), cliente };
  }

  async consultar(subdominio: string, token: string) {
    const { cliente, venceEn } = await this.vigente(subdominio, token);
    return { cliente, venceEn: venceEn.toISOString() };
  }

  async cerrar(subdominio: string, token: string) {
    const negocio = await this.negocio(subdominio);
    const sesion = await this.sesion(negocio.id, token);
    if (!sesion) throw sesionDeClienteNoValida();
    await this.deps.trabajo.ejecutar(negocio.id, (tx) => this.deps.sesiones.revocar(tx, sesion.id));
  }

  async historial(subdominio: string, token: string) {
    const negocio = await this.negocio(subdominio);
    const { trabajo, sesiones, pedidos, resumidor } = this.deps;
    return trabajo.ejecutar(negocio.id, async (tx) => {
      const sesion = token ? await sesiones.buscar(tx, resumidor.resumir(token)) : null;
      if (!sesion) throw sesionDeClienteNoValida();
      return {
        pedidos: await pedidos.historial(tx, negocio.id, sesion.cliente.id, PEDIDOS_DEL_HISTORIAL),
      };
    });
  }

  async identificar(negocioId: string, token: string) {
    return (await this.sesion(negocioId, token))?.cliente.id ?? null;
  }

  private async vigente(subdominio: string, token: string) {
    const negocio = await this.negocio(subdominio);
    const sesion = await this.sesion(negocio.id, token);
    if (!sesion) throw sesionDeClienteNoValida();
    return sesion;
  }

  private sesion(negocioId: string, token: string) {
    if (!token) return Promise.resolve(null);
    const { trabajo, sesiones, resumidor } = this.deps;
    return trabajo.ejecutar(negocioId, (tx) => sesiones.buscar(tx, resumidor.resumir(token)));
  }

  private async negocio(subdominio: string) {
    const negocio = await this.deps.negocios.ejecutar(subdominio);
    if (!negocio) throw negocioNoEncontrado();
    return negocio;
  }
}
