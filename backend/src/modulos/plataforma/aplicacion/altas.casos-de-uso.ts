import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { AltaConCarta } from '../dominio/alta-de-negocio';
import type { RepositorioDeNegocios } from '../dominio/negocio';
import { esSubdominioReservado } from '../dominio/subdominio';
import type { AdministrarNegocios } from './negocios.casos-de-uso';
import type {
  AmbitoDeAlta,
  AsistenteDeAltas,
  AvisoDeAltas,
  Operador,
  VerificadorDeOperador,
} from './puertos';

const INTENTOS_DE_SUBDOMINIO = 9;

export class PropuestasDeNegocio {
  constructor(
    private readonly deps: {
      asistente: AsistenteDeAltas;
      negocios: Pick<RepositorioDeNegocios, 'buscarPorSubdominio'>;
    },
  ) {}

  estado(ambito: AmbitoDeAlta) {
    return this.deps.asistente.estado(ambito);
  }

  async proponer(ambito: AmbitoDeAlta, descripcion: string) {
    const { resultado, cupo } = await this.deps.asistente.proponerNegocio(ambito, descripcion);
    return {
      propuesta: { ...resultado, subdominio: await this.libre(resultado.subdominio) },
      cupo,
    };
  }

  private async libre(base: string) {
    for (let intento = 1; intento <= INTENTOS_DE_SUBDOMINIO; intento++) {
      const candidato = intento === 1 ? base : `${base}-${intento}`;
      const ocupado =
        esSubdominioReservado(candidato) ||
        (await this.deps.negocios.buscarPorSubdominio(candidato)) !== null;
      if (!ocupado) return candidato;
    }
    return base;
  }
}

interface DependenciasDeAltaPropia {
  verificador: VerificadorDeOperador | null;
  negocios: Pick<RepositorioDeNegocios, 'buscarPorDueno'>;
  propuestas: PropuestasDeNegocio;
  administracion: Pick<AdministrarNegocios, 'darDeAlta'>;
  avisos: AvisoDeAltas | null;
  registrar: (datos: { negocioId: string }, accion: string) => void;
}

export class AltaPropia {
  constructor(private readonly deps: DependenciasDeAltaPropia) {}

  async identificar(credencial: string): Promise<Operador> {
    const { verificador } = this.deps;
    if (!verificador) {
      throw new ErrorDeDominio(
        'no-disponible',
        'cuentas-no-disponibles',
        'El acceso no está disponible.',
      );
    }
    const identidad = credencial ? await verificador.verificar(credencial) : null;
    if (!identidad) {
      throw new ErrorDeDominio(
        'no-autenticado',
        'credencial-no-valida',
        'Vuelve a ingresar con tu cuenta de Google.',
      );
    }
    return { correo: identidad.correo.toLowerCase(), nombre: identidad.nombre };
  }

  async estado(credencial: string) {
    const { correo } = await this.identificar(credencial);
    const [asistente, negocio] = await Promise.all([
      this.deps.propuestas.estado({ tipo: 'alta', correo }),
      this.deps.negocios.buscarPorDueno(correo),
    ]);
    return {
      ...asistente,
      negocio: negocio ? { nombre: negocio.nombre, subdominio: negocio.subdominio } : null,
    };
  }

  async proponer(credencial: string, descripcion: string) {
    const { correo } = await this.identificar(credencial);
    return this.deps.propuestas.proponer({ tipo: 'alta', correo }, descripcion);
  }

  async crear(credencial: string, datos: AltaConCarta) {
    const { negocios, administracion, avisos, registrar } = this.deps;
    const { correo } = await this.identificar(credencial);
    if (await negocios.buscarPorDueno(correo)) {
      throw new ErrorDeDominio(
        'conflicto',
        'alta-ya-registrada',
        'Tu cuenta ya tiene un negocio en Venddy.',
      );
    }
    const resultado = await administracion.darDeAlta(datos, correo);
    const negocioId = resultado.negocio.id;
    registrar({ negocioId }, 'Alta propia de negocio');
    avisos
      ?.avisar({
        nombre: resultado.negocio.nombre,
        subdominio: resultado.negocio.subdominio,
        correo,
      })
      .catch(() => registrar({ negocioId }, 'Aviso de alta sin enviar'));
    return resultado;
  }
}
