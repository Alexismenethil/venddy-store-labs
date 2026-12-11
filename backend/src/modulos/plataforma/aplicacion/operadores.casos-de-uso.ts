import type { GeneradorDeTokens, Resumidor } from '../../../compartido/aplicacion/credenciales';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { esOperador, HORAS_DE_SESION_DE_OPERADOR } from '../dominio/operador';
import type { RepositorioDeSesionesDeOperador, VerificadorDeOperador } from './puertos';

interface Dependencias {
  operadores: readonly string[];
  verificador: VerificadorDeOperador | null;
  sesiones: RepositorioDeSesionesDeOperador;
  tokens: GeneradorDeTokens;
  resumidor: Resumidor;
}

export class IngresoDeOperadores {
  constructor(private readonly deps: Dependencias) {}

  acceso() {
    const { verificador } = this.deps;
    if (!verificador) return { proveedor: null };
    return verificador.proveedor === 'google'
      ? { proveedor: 'google' as const, clienteId: verificador.clienteId }
      : { proveedor: 'local' as const };
  }

  async ingresar(credencial: string) {
    const { operadores, verificador, sesiones, tokens, resumidor } = this.deps;
    if (!verificador) {
      throw new ErrorDeDominio(
        'no-disponible',
        'cuentas-no-disponibles',
        'El acceso no está disponible.',
      );
    }
    const identidad = await verificador.verificar(credencial);
    if (!identidad) {
      throw new ErrorDeDominio(
        'no-autenticado',
        'credencial-no-valida',
        'La credencial no es válida.',
      );
    }
    const correo = identidad.correo.toLowerCase();
    if (!esOperador(correo, operadores)) {
      throw new ErrorDeDominio(
        'prohibido',
        'operador-no-autorizado',
        'Tu cuenta no tiene acceso a la plataforma.',
      );
    }

    const operador = { correo, nombre: identidad.nombre };
    const token = tokens.generar();
    const venceEn = new Date(Date.now() + HORAS_DE_SESION_DE_OPERADOR * 60 * 60 * 1000);
    await sesiones.crear(operador, resumidor.resumir(token), venceEn);
    return { token, operador, venceEn: venceEn.toISOString() };
  }

  async consultar(token: string) {
    const { operadores, sesiones, resumidor } = this.deps;
    const sesion = token ? await sesiones.buscarVigente(resumidor.resumir(token)) : null;
    if (!sesion || !esOperador(sesion.operador.correo, operadores)) {
      throw new ErrorDeDominio(
        'no-autenticado',
        'sesion-no-valida',
        'Vuelve a ingresar a la plataforma.',
      );
    }
    return sesion;
  }

  async cerrar(token: string) {
    const { id } = await this.consultar(token);
    await this.deps.sesiones.revocar(id);
  }
}
