import type { GeneradorDeTokens, Resumidor } from '../../../compartido/aplicacion/credenciales';
import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { venceSesion } from '../dominio/acceso';
import type { RepositorioDePersonal, RepositorioDeSesiones, ResumidorDePin } from './puertos';

export class AccesoBloqueado extends Error {
  constructor(readonly segundos: number) {
    super('El ingreso está bloqueado temporalmente.');
  }
}

interface Dependencias {
  trabajo: UnidadDeTrabajo;
  personal: RepositorioDePersonal;
  sesiones: RepositorioDeSesiones;
  pin: ResumidorDePin;
  resumidor: Resumidor;
  tokens: GeneradorDeTokens;
}

export class SesionesDelPersonal {
  constructor(private readonly deps: Dependencias) {}

  async listarAcceso(negocioId: string) {
    const { trabajo, personal } = this.deps;
    const personas = await trabajo.ejecutar(negocioId, (tx) => personal.listar(tx, true));
    return personas.map(({ id, nombre }) => ({ id, nombre }));
  }

  async iniciar(negocioId: string, id: string, pin: string) {
    const { trabajo, personal, sesiones, tokens, resumidor } = this.deps;
    const anterior = await trabajo.ejecutar(negocioId, (tx) => personal.credencial(tx, id));
    const segundos = anterior?.activo ? espera(anterior.bloqueadoHasta) : 0;
    if (segundos > 0) throw new AccesoBloqueado(segundos);

    const valido = await this.deps.pin.coincide(
      pin,
      anterior?.activo ? anterior.pinResumen : undefined,
    );
    if (!anterior?.activo) throw credencialesNoValidas();

    const resultado = await trabajo.ejecutar(negocioId, async (tx) => {
      const actual = await personal.credencial(tx, id, true);
      if (!actual?.activo || actual.pinResumen !== anterior.pinResumen) return null;
      if (!valido) {
        await personal.registrarFallo(tx, id);
        return null;
      }
      const segundos = espera(actual.bloqueadoHasta);
      if (segundos > 0) throw new AccesoBloqueado(segundos);

      await personal.reiniciarIntentos(tx, id);
      const token = tokens.generar();
      const venceEn = venceSesion(new Date());
      await sesiones.crear(tx, negocioId, id, resumidor.resumir(token), venceEn);
      return { token, venceEn, persona: { id, nombre: actual.nombre, rol: actual.rol } };
    });
    if (!resultado) throw credencialesNoValidas();
    return resultado;
  }

  async consultar(negocioId: string, token: string) {
    const { trabajo, sesiones, resumidor } = this.deps;
    const vigente = await trabajo.ejecutar(negocioId, (tx) =>
      sesiones.buscar(tx, resumidor.resumir(token)),
    );
    if (!vigente) throw sesionNoValida();
    return vigente;
  }

  cerrar(negocioId: string, sesionId: string) {
    return this.deps.trabajo.ejecutar(negocioId, (tx) => this.deps.sesiones.revocar(tx, sesionId));
  }
}

function espera(bloqueadoHasta: Date | null) {
  return bloqueadoHasta
    ? Math.max(0, Math.ceil((bloqueadoHasta.getTime() - Date.now()) / 1000))
    : 0;
}
function credencialesNoValidas() {
  return new ErrorDeDominio(
    'no-autenticado',
    'credenciales-no-validas',
    'Comprueba la persona y el PIN.',
  );
}
export function sesionNoValida() {
  return new ErrorDeDominio('no-autenticado', 'sesion-no-valida', 'Vuelve a iniciar sesión.');
}
