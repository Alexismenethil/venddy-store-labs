import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { ClientePrisma } from './compartido/infraestructura/prisma';
import type { CanalDeTiempoReal } from './compartido/infraestructura/tiempo-real';
import {
  type DocumentoOpenApi,
  rutasDeDocumentacion,
  validadorDelContrato,
} from './compartido/presentacion/contrato';
import {
  manejadorDeErrores,
  rutaNoEncontrada,
} from './compartido/presentacion/manejador-de-errores';
import { registroDeSolicitudes } from './compartido/presentacion/registro-de-solicitudes';
import { type ConsultaDeSalud, rutasDeSalud } from './compartido/presentacion/salud.rutas';
import { type OpcionesDeSeguridad, seguridad } from './compartido/presentacion/seguridad';
import type { AltaDelAdministrador, RevocacionDelPersonal } from './modulos/administracion';
import { crearModuloAdministracion } from './modulos/administracion/administracion.modulo';
import type { ModeloDeLenguaje } from './modulos/asistente';
import { crearModuloAsistente, modeloDeLenguaje } from './modulos/asistente/asistente.modulo';
import { crearModuloCaja } from './modulos/caja/caja.modulo';
import { IDS_DE_PALETA, PALETAS } from './modulos/catalogo';
import { crearModuloCatalogo } from './modulos/catalogo/catalogo.modulo';
import type { VerificadorDeIdentidad } from './modulos/fidelidad';
import { crearModuloFidelidad, verificadorDeClientes } from './modulos/fidelidad/fidelidad.modulo';
import { crearModuloInventario } from './modulos/inventario/inventario.modulo';
import type { EstacionPrincipal, NotificadorDePedidos } from './modulos/pedidos';
import { crearModuloPedidos } from './modulos/pedidos/pedidos.modulo';
import type { AvisoDeAltas } from './modulos/plataforma';
import { avisosDeAltas, crearModuloPlataforma } from './modulos/plataforma/plataforma.modulo';
import { crearModuloReportes } from './modulos/reportes/reportes.modulo';

export interface DependenciasDeApp {
  configuracion: OpcionesDeSeguridad & {
    proxiesConfiables: number;
    cartaTtlMs: number;
    directorioDeFotos?: string;
    urlPublicaDeFotos?: string;
    secretoDeSeguimiento: string;
    pedidosPorMinutoPorMesa: number;
    googleClientId?: string;
    cuentasLocales?: boolean;
    operadoresDePlataforma?: string[];
    geminiClave?: string;
    geminiModelo?: string;
    iaDeDemostracion?: boolean;
    resendClave?: string;
    correoRemitente?: string;
  };
  verificadorDeClientes?: VerificadorDeIdentidad | null;
  modeloDeLenguaje?: ModeloDeLenguaje | null;
  avisoDeAltas?: AvisoDeAltas | null;
  notificadorDePedidos?: NotificadorDePedidos;
  canalDeTiempoReal?: CanalDeTiempoReal;
  bitacora: Logger;
  prisma: ClientePrisma;
  contrato: DocumentoOpenApi;
  consultarSalud: ConsultaDeSalud;
  version: string;
  validarRespuestas: boolean;
}

export function crearApp(dependencias: DependenciasDeApp): Express {
  const { configuracion, bitacora, prisma, contrato, consultarSalud, version, validarRespuestas } =
    dependencias;
  const verificador =
    dependencias.verificadorDeClientes === undefined
      ? verificadorDeClientes(configuracion)
      : dependencias.verificadorDeClientes;
  const altaDelAdministrador: AltaDelAdministrador = {
    preparar: (datos) => administracion.altaDelAdministrador.preparar(datos),
    registrar: (tx, id, preparado) =>
      administracion.altaDelAdministrador.registrar(tx, id, preparado),
  };
  const revocacionDelPersonal: RevocacionDelPersonal = {
    revocarTodas: (tx, id) => administracion.revocacionDelPersonal.revocarTodas(tx, id),
  };
  const estacionPrincipal: EstacionPrincipal = {
    crear: (tx, id) => pedidos.estacionPrincipal.crear(tx, id),
  };
  const asistente = crearModuloAsistente({
    prisma,
    bitacora,
    modelo:
      dependencias.modeloDeLenguaje === undefined
        ? modeloDeLenguaje(configuracion)
        : dependencias.modeloDeLenguaje,
    paletas: IDS_DE_PALETA.map((id) => ({ id, nombre: PALETAS[id].nombre })),
  });
  const plataforma = crearModuloPlataforma({
    prisma,
    bitacora,
    operadores: configuracion.operadoresDePlataforma ?? [],
    verificador,
    altaDelAdministrador,
    revocacionDelPersonal,
    estacionPrincipal,
    cartaInicial: { crear: (tx, id, carta) => catalogo.cartaInicial.crear(tx, id, carta) },
    asistente,
    avisos:
      dependencias.avisoDeAltas === undefined
        ? avisosDeAltas(configuracion)
        : dependencias.avisoDeAltas,
  });
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', configuracion.proxiesConfiables);

  app.use(registroDeSolicitudes(bitacora));
  app.use(seguridad(configuracion));
  app.use(express.json({ limit: '100kb' }));

  const administracion = crearModuloAdministracion(prisma, (subdominio) =>
    plataforma.buscarNegocio.ejecutar(subdominio),
  );
  function accesoDeOperacion(res: Parameters<typeof administracion.accesoPersonal>[0]) {
    const { negocioId, sesion } = administracion.accesoPersonal(res);
    return { negocioId, persona: sesion.persona };
  }
  const inventario = crearModuloInventario(prisma, (id) => catalogo.invalidarCarta(id), {
    reglas: [administracion.autenticar, administracion.exigirPermiso('ajustar-stock')],
    acceso: accesoDeOperacion,
  });
  const catalogo = crearModuloCatalogo({
    prisma,
    buscarNegocio: plataforma.buscarNegocio,
    cartaTtlMs: configuracion.cartaTtlMs,
    directorioDeFotos: configuracion.directorioDeFotos ?? './fotos-locales',
    urlPublicaDeFotos: configuracion.urlPublicaDeFotos ?? 'http://localhost:4000/fotos',
    existencias: inventario.consulta,
    proteccion: {
      reglas: [
        administracion.autenticar,
        administracion.exigirPermiso('configurar-catalogo-y-personal'),
      ],
      negocioAutenticado: administracion.negocioAutenticado,
    },
  });
  app.use(catalogo.archivos);
  app.use(rutasDeDocumentacion(contrato));
  app.use(validadorDelContrato(contrato, validarRespuestas));
  app.use(rutasDeSalud(consultarSalud, version));
  app.use(catalogo.rutas, administracion.rutas, inventario.rutas);
  const pedidos = crearModuloPedidos({
    prisma,
    bitacora,
    negocios: plataforma.buscarNegocio,
    oferta: catalogo.oferta,
    secciones: catalogo.secciones,
    existencias: inventario.existencias,
    secretoDeSeguimiento: configuracion.secretoDeSeguimiento,
    pedidosPorMinutoPorMesa: configuracion.pedidosPorMinutoPorMesa,
    notificador: dependencias.notificadorDePedidos,
    canalDeTiempoReal: dependencias.canalDeTiempoReal,
    clientes: {
      identificar: (negocioId, token) => fidelidad.identificacion.identificar(negocioId, token),
    },
    proteccionDeCocina: {
      reglas: [administracion.autenticar, administracion.exigirPermiso('cambiar-preparacion')],
      acceso: accesoDeOperacion,
    },
    proteccionDeCorrecciones: {
      reglas: [administracion.autenticar, administracion.exigirPermiso('cobrar-y-anular')],
      acceso: accesoDeOperacion,
    },
    proteccionDeMesas: {
      reglas: [
        administracion.autenticar,
        administracion.exigirPermiso('configurar-catalogo-y-personal'),
      ],
      negocioAutenticado: administracion.negocioAutenticado,
    },
  });
  app.use(pedidos.rutas);
  const fidelidad = crearModuloFidelidad({
    prisma,
    negocios: plataforma.buscarNegocio,
    pedidos: pedidos.pedidosDeClientes,
    verificador,
    proteccion: {
      reglas: [administracion.autenticar, administracion.exigirPermiso('consultar-clientes')],
      negocioAutenticado: administracion.negocioAutenticado,
    },
  });
  app.use(fidelidad.rutas, plataforma.rutas);
  const caja = crearModuloCaja(prisma, pedidos.cuentasPorCobrar, pedidos.cierreDePedidos, {
    turno: [administracion.autenticar, administracion.exigirPermiso('turno-y-arqueo')],
    cobro: [administracion.autenticar, administracion.exigirPermiso('cobrar-y-anular')],
    acceso: accesoDeOperacion,
  });
  app.use(caja.rutas);
  app.use(
    crearModuloReportes(
      prisma,
      caja.ventas,
      pedidos.productosVendidos,
      {
        reglas: [administracion.autenticar, administracion.exigirPermiso('consultar-reportes')],
        negocioAutenticado: administracion.negocioAutenticado,
      },
      {
        estado: (negocioId) => asistente.estado({ tipo: 'negocio', negocioId }),
        leer: async (negocioId, reporte) => {
          const { resultado, cupo } = await asistente.leerVentas(negocioId, reporte);
          return { lectura: resultado, cupo };
        },
        responder: async (negocioId, pregunta, reporte) => {
          const { resultado, cupo } = await asistente.responderPregunta(
            negocioId,
            pregunta,
            reporte,
          );
          return { respuesta: resultado, cupo };
        },
      },
    ),
  );
  dependencias.canalDeTiempoReal?.configurarAutorizacion(async (subdominio, token) => {
    const acceso = await administracion.autorizarOperacion(
      subdominio,
      token,
      'cambiar-preparacion',
    );
    return (await pedidos.cocina.estacionesVisibles(acceso)).map(({ id }) => id);
  });

  app.use(rutaNoEncontrada);
  app.use(manejadorDeErrores());
  return app;
}
