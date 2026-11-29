import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { type Rol, validarPin } from '../dominio/acceso';
import type {
  CambioDePersona,
  RepositorioDePersonal,
  RepositorioDeSesiones,
  ResumidorDePin,
} from './puertos';

export class AdministrarPersonal {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly personal: RepositorioDePersonal,
    private readonly sesiones: RepositorioDeSesiones,
    private readonly pin: ResumidorDePin,
  ) {}

  listar(negocioId: string) {
    return this.trabajo.ejecutar(negocioId, (tx) => this.personal.listar(tx));
  }

  async crear(negocioId: string, { nombre, rol, pin }: { nombre: string; rol: Rol; pin: string }) {
    validarPin(pin);
    const pinResumen = await this.pin.resumir(pin);
    return this.trabajo.ejecutar(negocioId, (tx) =>
      this.personal.crear(tx, { negocioId, nombre: nombre.trim(), rol, pinResumen }),
    );
  }

  cambiar(negocioId: string, id: string, cambio: CambioDePersona) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      const activos = await this.personal.bloquearAdministradores(tx);
      const persona = await this.personal.credencial(tx, id, true);
      if (!persona) throw personaNoEncontrada();
      if (
        activos <= 1 &&
        persona.activo &&
        persona.rol === 'administrador' &&
        (cambio.activo === false || (cambio.rol && cambio.rol !== 'administrador'))
      ) {
        throw new ErrorDeDominio(
          'conflicto',
          'ultimo-administrador',
          'Debe quedar un administrador activo.',
        );
      }
      const actualizada = await this.personal.cambiar(tx, id, {
        ...cambio,
        nombre: cambio.nombre?.trim(),
      });
      if (cambio.activo === false) await this.sesiones.revocarDePersona(tx, id);
      return actualizada;
    });
  }

  async restablecer(negocioId: string, id: string, pin: string) {
    validarPin(pin);
    const pinResumen = await this.pin.resumir(pin);
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      if (!(await this.personal.credencial(tx, id, true))) throw personaNoEncontrada();
      await this.personal.restablecerPin(tx, id, pinResumen);
      await this.sesiones.revocarDePersona(tx, id);
    });
  }

  revocar(negocioId: string, id: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      if (!(await this.personal.credencial(tx, id, true))) throw personaNoEncontrada();
      await this.sesiones.revocarDePersona(tx, id);
    });
  }
}
function personaNoEncontrada() {
  return new ErrorDeDominio(
    'no-encontrado',
    'persona-no-encontrada',
    'No se encontró esa persona.',
  );
}
