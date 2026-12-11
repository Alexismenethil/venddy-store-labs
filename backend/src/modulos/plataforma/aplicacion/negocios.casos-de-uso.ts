import type {
  Transaccion,
  UnidadDeTrabajo,
} from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import type { AltaDelAdministrador, RevocacionDelPersonal } from '../../administracion';
import type { EstacionPrincipal } from '../../pedidos';
import { type AltaConCarta, validarAltaDeNegocio } from '../dominio/alta-de-negocio';
import type { CambioDeNegocio, Negocio, RepositorioDeNegocios } from '../dominio/negocio';
import { hoyEnLima, sumarMeses, validarPagadoHasta, vigenciaDe } from '../dominio/vigencia';
import type { CartaInicial, SesionDeOperador } from './puertos';

interface Dependencias {
  negocios: RepositorioDeNegocios<Transaccion>;
  trabajo: UnidadDeTrabajo;
  altaDelAdministrador: AltaDelAdministrador;
  revocacionDelPersonal: RevocacionDelPersonal;
  estacionPrincipal: EstacionPrincipal;
  cartaInicial: CartaInicial;
  registrar: (datos: { negocioId: string; sesionDeOperadorId: string }, accion: string) => void;
}

function ficha(negocio: Negocio, hoy: string) {
  return {
    ...negocio,
    creadoEn: negocio.creadoEn.toISOString(),
    vigencia: vigenciaDe(negocio.pagadoHasta, hoy),
  };
}

export class AdministrarNegocios {
  constructor(private readonly deps: Dependencias) {}

  async listar() {
    const hoy = hoyEnLima(new Date());
    const negocios = (await this.deps.negocios.listar()).map((negocio) => ficha(negocio, hoy));
    const activos = negocios.filter(({ estado }) => estado === 'activo');
    return {
      resumen: {
        activos: activos.length,
        porCobrar: activos.filter(({ vigencia }) => vigencia !== 'al-dia').length,
        suspendidos: negocios.length - activos.length,
      },
      negocios,
    };
  }

  async crear(datos: AltaConCarta, sesion: SesionDeOperador) {
    const resultado = await this.darDeAlta(datos);
    this.deps.registrar(
      { negocioId: resultado.negocio.id, sesionDeOperadorId: sesion.id },
      'Alta de negocio',
    );
    return resultado;
  }

  async darDeAlta({ carta, ...datos }: AltaConCarta, correoDelDueno: string | null = null) {
    const { negocios, trabajo, altaDelAdministrador, estacionPrincipal, cartaInicial } = this.deps;
    const { administrador, ...alta } = validarAltaDeNegocio(datos);
    const preparado = await altaDelAdministrador.preparar(administrador);
    const id = await negocios.nuevoId();
    const hoy = hoyEnLima(new Date());
    return trabajo.ejecutar(id, async (tx) => {
      const negocio = await negocios.crear(tx, {
        ...alta,
        id,
        estado: 'activo',
        pagadoHasta: sumarMeses(hoy, 1),
        correoDelDueno,
      });
      const persona = await altaDelAdministrador.registrar(tx, id, preparado);
      await estacionPrincipal.crear(tx, id);
      if (carta) await cartaInicial.crear(tx, id, carta);
      return { negocio: ficha(negocio, hoy), administrador: persona };
    });
  }

  async cambiar(id: string, cambio: CambioDeNegocio, sesion: SesionDeOperador) {
    const { negocios, trabajo, revocacionDelPersonal, registrar } = this.deps;
    const hoy = hoyEnLima(new Date());
    const { negocio, aplicado } = await trabajo.ejecutar(id, async (tx) => {
      const actual = await negocios.bloquear(tx, id);
      if (!actual) {
        throw new ErrorDeDominio('no-encontrado', 'negocio-no-encontrado', 'El negocio no existe.');
      }

      const aplicado: CambioDeNegocio = {};
      if (cambio.pagadoHasta !== undefined) {
        validarPagadoHasta(cambio.pagadoHasta, hoyEnLima(actual.creadoEn), hoy);
        if (cambio.pagadoHasta !== actual.pagadoHasta) aplicado.pagadoHasta = cambio.pagadoHasta;
      }
      if (cambio.estado !== undefined && cambio.estado !== actual.estado) {
        aplicado.estado = cambio.estado;
      }
      if (Object.keys(aplicado).length === 0) return { negocio: actual, aplicado };

      const negocio = await negocios.cambiar(tx, id, aplicado);
      if (aplicado.estado === 'suspendido') await revocacionDelPersonal.revocarTodas(tx, id);
      return { negocio, aplicado };
    });

    const datos = { negocioId: id, sesionDeOperadorId: sesion.id };
    if (aplicado.estado) {
      registrar(
        datos,
        aplicado.estado === 'activo' ? 'Reactivación de negocio' : 'Suspensión de negocio',
      );
    }
    if (aplicado.pagadoHasta) registrar(datos, 'Pago de negocio registrado');
    return ficha(negocio, hoy);
  }
}
