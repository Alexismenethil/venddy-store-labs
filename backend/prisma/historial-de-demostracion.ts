import { createHash } from 'node:crypto';
import type { ClientePrisma } from '../src/compartido/infraestructura/prisma';
import type { MedioDePago, Prisma } from '../src/generated/prisma/client';
import { idFijo, SUBDOMINIOS_DE_DEMOSTRACION } from './semilla';

const DIAS = 35;
const LOTE = 1_000;
const FONDO = 20_000;
const MINUTO = 60_000;
const PEDIDOS_POR_DIA: Record<string, number> = { 'dulce-portal': 22, 'cafe-alameda': 28 };
const HORAS: ReadonlyArray<readonly [number, number]> = [
  [9, 3],
  [10, 5],
  [11, 7],
  [12, 11],
  [13, 14],
  [14, 10],
  [15, 6],
  [16, 6],
  [17, 8],
  [18, 10],
  [19, 12],
  [20, 9],
  [21, 4],
];
const MEDIOS: ReadonlyArray<readonly [MedioDePago, number]> = [
  ['efectivo', 33],
  ['yape', 31],
  ['plin', 12],
  ['tarjeta', 19],
  ['transferencia', 5],
];
const POR_DIA_DE_LA_SEMANA = [1.35, 0.8, 0.9, 0.95, 1.05, 1.3, 1.45];
const NOMBRES = [
  'Lucía',
  'Mateo',
  'Sofía',
  'Sebastián',
  'Valentina',
  'Santiago',
  'Isabella',
  'Thiago',
  'Mariana',
  'Adrián',
  'Fernanda',
  'Joaquín',
  'Renata',
  'Nicolás',
  'Daniela',
  'Rodrigo',
];
const CLIENTES: ReadonlyArray<readonly [string, string, number]> = [
  ['Valeria Ríos', 'valeria.rios', 9],
  ['Diego Paredes', 'diego.paredes', 7],
  ['Camila Quispe', 'camila.quispe', 6],
  ['Lucía Mendoza', 'lucia.mendoza', 5],
  ['Mateo Huamán', 'mateo.huaman', 5],
  ['Sofía Vargas', 'sofia.vargas', 4],
  ['Andrés Salazar', 'andres.salazar', 4],
  ['Gabriela Torres', 'gabriela.torres', 3],
  ['Renzo Cárdenas', 'renzo.cardenas', 3],
  ['Ximena Rojas', 'ximena.rojas', 3],
  ['Bruno Castillo', 'bruno.castillo', 2],
  ['Paula Gutiérrez', 'paula.gutierrez', 2],
  ['Emilio Flores', 'emilio.flores', 2],
  ['Andrea Chávez', 'andrea.chavez', 2],
  ['Gonzalo Ramos', 'gonzalo.ramos', 1],
  ['Daniela Espinoza', 'daniela.espinoza', 1],
  ['Joaquín Medina', 'joaquin.medina', 1],
  ['Antonella Pérez', 'antonella.perez', 1],
  ['Sergio Navarro', 'sergio.navarro', 1],
  ['Micaela Soto', 'micaela.soto', 1],
  ['Tomás Alvarado', 'tomas.alvarado', 1],
  ['Carla Benavides', 'carla.benavides', 1],
  ['Iván Morales', 'ivan.morales', 1],
  ['Fiorella León', 'fiorella.leon', 1],
];

type Azar = () => number;

function azarCon(semilla: string): Azar {
  let estado = Number.parseInt(createHash('sha256').update(semilla).digest('hex').slice(0, 8), 16);
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function elegir<T>(azar: Azar, opciones: ReadonlyArray<readonly [T, number]>): T {
  let resto = azar() * opciones.reduce((suma, [, peso]) => suma + peso, 0);
  for (const [opcion, peso] of opciones) {
    resto -= peso;
    if (resto < 0) return opcion;
  }
  return (opciones.at(-1) as readonly [T, number])[0];
}

const fechaEnLima = (instante: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(instante);
const enLima = (fecha: string, minutos: number) =>
  new Date(Date.parse(`${fecha}T00:00:00-05:00`) + minutos * MINUTO);

async function enLotes<T>(filas: T[], crear: (lote: T[]) => Promise<unknown>) {
  for (let inicio = 0; inicio < filas.length; inicio += LOTE)
    await crear(filas.slice(inicio, inicio + LOTE));
}

export async function sembrarHistorial(prisma: ClientePrisma, hoy = new Date()): Promise<string[]> {
  const sembrados: string[] = [];
  for (const subdominio of SUBDOMINIOS_DE_DEMOSTRACION) {
    const sembrado = await prisma.$transaction(
      (tx) => sembrarHistorialDe(tx, subdominio, hoy.getTime()),
      { timeout: 120_000 },
    );
    if (sembrado) sembrados.push(subdominio);
  }
  return sembrados;
}

async function sembrarHistorialDe(
  tx: Prisma.TransactionClient,
  subdominio: string,
  ahora: number,
): Promise<boolean> {
  const negocioId = idFijo(`negocio:${subdominio}`);
  const id = (clave: string) => idFijo(`${subdominio}:historial:${clave}`);
  if (await tx.turnoDeCaja.findUnique({ where: { id: id('turno:0') }, select: { id: true } }))
    return false;

  const [productos, estaciones, mesas, cajero, administrador] = await Promise.all([
    tx.producto.findMany({
      where: { negocioId, disponible: true },
      orderBy: [{ seccion: { orden: 'asc' } }, { orden: 'asc' }],
      select: {
        id: true,
        nombre: true,
        foto: true,
        seccionId: true,
        tamanos: {
          orderBy: { orden: 'asc' },
          select: { id: true, nombre: true, precioCentimos: true },
        },
      },
    }),
    tx.seccionEnEstacion.findMany({ where: { negocioId } }),
    tx.mesa.findMany({ where: { negocioId, activa: true }, select: { id: true, nombre: true } }),
    tx.personal.findFirst({
      where: { negocioId, rol: 'caja' },
      select: { id: true, nombre: true },
    }),
    tx.personal.findFirst({ where: { negocioId, rol: 'administrador' }, select: { id: true } }),
  ]);
  const estacionDe = new Map(estaciones.map((fila) => [fila.seccionId, fila.estacionId]));
  const vendibles = productos.filter(
    (producto) => producto.tamanos.length > 0 && estacionDe.has(producto.seccionId),
  );
  if (!cajero || !administrador || mesas.length === 0 || vendibles.length === 0) return false;

  const azar = azarCon(subdominio);
  const pesos = vendibles.map(
    (producto, indice) =>
      [producto, 1 + azar() * 4 + (indice === 0 || producto.foto ? 2 : 0)] as const,
  );
  const clientes = await clientesDe(tx, negocioId, id, ahora);

  const [pedidosPrevios, notasPrevias] = await Promise.all([
    tx.contadorDePedidos.findUnique({ where: { negocioId } }),
    tx.contadorDeNotas.findUnique({ where: { negocioId } }),
  ]);
  let numeroDePedido = pedidosPrevios?.ultimo ?? 0;
  let numeroDeNota = notasPrevias?.ultimo ?? 0;

  const turnos: Prisma.TurnoDeCajaCreateManyInput[] = [];
  const cobros: Prisma.CobroCreateManyInput[] = [];
  const pagos: Prisma.PagoDeCobroCreateManyInput[] = [];
  const pedidos: Prisma.PedidoUncheckedCreateInput[] = [];
  const lineas: Prisma.LineaDePedidoCreateManyInput[] = [];
  const visitas = new Map<string, Date>();

  for (let atras = DIAS; atras >= 1; atras--) {
    const fecha = fechaEnLima(ahora - atras * 86_400_000);
    const dia = DIAS - atras;
    const turnoId = id(`turno:${dia}`);
    const factor =
      (POR_DIA_DE_LA_SEMANA[new Date(`${fecha}T12:00:00-05:00`).getUTCDay()] ?? 1) *
      (0.82 + (0.3 * dia) / DIAS) *
      (0.85 + azar() * 0.3);
    const cantidad = Math.round((PEDIDOS_POR_DIA[subdominio] ?? 20) * factor);
    const totales: Record<MedioDePago, number> = {
      efectivo: 0,
      yape: 0,
      plin: 0,
      tarjeta: 0,
      transferencia: 0,
    };
    const minutos = Array.from(
      { length: cantidad },
      () => elegir(azar, HORAS) * 60 + Math.floor(azar() * 60),
    ).sort((a, b) => a - b);

    minutos.forEach((minuto, orden) => {
      const pedidoId = id(`pedido:${dia}:${orden}`);
      const mesa = mesas[Math.floor(azar() * mesas.length)] as (typeof mesas)[number];
      const cliente = azar() < 0.38 ? elegir(azar, clientes) : null;
      const recibidoEn = enLima(fecha, minuto);
      let total = 0;
      const cuantas = elegir(azar, [
        [1, 5],
        [2, 4],
        [3, 2],
      ] as const);
      for (let indice = 0; indice < cuantas; indice++) {
        const producto = elegir(azar, pesos);
        const tamano = producto.tamanos[
          Math.floor(azar() * producto.tamanos.length)
        ] as (typeof producto.tamanos)[number];
        const unidades = azar() < 0.8 ? 1 : 2;
        const subtotal = tamano.precioCentimos * unidades;
        total += subtotal;
        lineas.push({
          negocioId,
          pedidoId,
          indice,
          productoId: producto.id,
          producto: producto.nombre,
          tamanoId: tamano.id,
          tamano: tamano.nombre,
          precioUnitarioCentimos: tamano.precioCentimos,
          cantidad: unidades,
          subtotalCentimos: subtotal,
          sabores: [],
          toppings: [],
          estacionId: estacionDe.get(producto.seccionId) as string,
          foto: producto.foto,
        });
      }
      numeroDePedido += 1;
      const base = {
        id: pedidoId,
        negocioId,
        mesaId: mesa.id,
        mesaNombre: mesa.nombre,
        numero: numeroDePedido,
        totalCentimos: total,
        recibidoEn,
        clienteNombre: cliente
          ? (cliente.nombre.split(' ')[0] ?? '')
          : elegir(
              azar,
              NOMBRES.map((nombre) => [nombre, 1] as const),
            ),
        consumo: azar() < 0.27 ? ('llevar' as const) : ('mesa' as const),
        clienteId: cliente?.id ?? null,
      };
      if (cliente) visitas.set(cliente.id, recibidoEn);
      if (azar() < 0.02) {
        pedidos.push({
          ...base,
          estado: 'anulado',
          anuladoEn: new Date(recibidoEn.getTime() + 6 * MINUTO),
          anuladoPorId: administrador.id,
          motivoDeAnulacion: 'El cliente se retiró antes de la preparación.',
        });
        return;
      }
      const cobroId = id(`cobro:${dia}:${orden}`);
      const medio = elegir(azar, MEDIOS);
      const cobradoEn = new Date(
        Math.min(
          recibidoEn.getTime() + (18 + Math.floor(azar() * 40)) * MINUTO,
          enLima(fecha, 22 * 60 + 10).getTime(),
        ),
      );
      const recibido = medio === 'efectivo' ? Math.ceil(total / 1_000) * 1_000 : null;
      numeroDeNota += 1;
      totales[medio] += total;
      pedidos.push({ ...base, estado: 'entregado', cobroId, cobradoEn });
      cobros.push({
        id: cobroId,
        negocioId,
        turnoId,
        numero: numeroDeNota,
        mesa: mesa.nombre,
        cajeroId: cajero.id,
        cajero: cajero.nombre,
        totalCentimos: total,
        vueltoCentimos: recibido === null ? 0 : recibido - total,
        creadoEn: cobradoEn,
      });
      pagos.push({ negocioId, cobroId, medio, montoCentimos: total, recibidoCentimos: recibido });
    });

    const esperado = FONDO + totales.efectivo;
    const diferencia =
      azar() < 0.15
        ? elegir(azar, [
            [-200, 2],
            [-50, 2],
            [100, 1],
          ] as const)
        : 0;
    turnos.push({
      id: turnoId,
      negocioId,
      aperturaPorId: cajero.id,
      abiertoEn: enLima(fecha, 8 * 60 + 40),
      fondoCentimos: FONDO,
      cierrePorId: cajero.id,
      cerradoEn: enLima(fecha, 22 * 60 + 20),
      esperadoCentimos: esperado,
      contadoCentimos: esperado + diferencia,
      diferenciaCentimos: diferencia,
      observacion:
        diferencia < 0
          ? 'Faltó sencillo al cierre.'
          : diferencia > 0
            ? 'Sobró sencillo al cierre.'
            : '',
      totalesPorMedio: totales,
    });
  }

  await enLotes(turnos, (data) => tx.turnoDeCaja.createMany({ data }));
  await enLotes(cobros, (data) => tx.cobro.createMany({ data }));
  await enLotes(pagos, (data) => tx.pagoDeCobro.createMany({ data }));
  await enLotes(pedidos, (data) => tx.pedido.createMany({ data }));
  await enLotes(lineas, (data) => tx.lineaDePedido.createMany({ data }));
  for (const [clienteId, ultima] of visitas)
    await tx.cliente.updateMany({
      where: { id: clienteId, ultimoIngresoEn: { lt: ultima } },
      data: { ultimoIngresoEn: ultima },
    });
  await tx.contadorDePedidos.upsert({
    where: { negocioId },
    create: { negocioId, ultimo: numeroDePedido },
    update: { ultimo: numeroDePedido },
  });
  await tx.contadorDeNotas.upsert({
    where: { negocioId },
    create: { negocioId, ultimo: numeroDeNota },
    update: { ultimo: numeroDeNota },
  });
  return true;
}

async function clientesDe(
  tx: Prisma.TransactionClient,
  negocioId: string,
  id: (clave: string) => string,
  ahora: number,
) {
  const registradoEn = new Date(ahora - (DIAS + 10) * 86_400_000);
  await tx.cliente.createMany({
    data: CLIENTES.map(([nombre, usuario]) => ({
      id: id(`cliente:${usuario}`),
      negocioId,
      proveedor: 'local' as const,
      sujeto: `local:${usuario}@correo.test`,
      correo: `${usuario}@correo.test`,
      nombre,
      registradoEn,
      ultimoIngresoEn: registradoEn,
    })),
    skipDuplicates: true,
  });
  const filas = await tx.cliente.findMany({
    where: {
      negocioId,
      sujeto: { in: CLIENTES.map(([, usuario]) => `local:${usuario}@correo.test`) },
    },
    select: { id: true, nombre: true, sujeto: true },
  });
  const porSujeto = new Map(filas.map((fila) => [fila.sujeto, fila]));
  return CLIENTES.flatMap(([, usuario, peso]) => {
    const fila = porSujeto.get(`local:${usuario}@correo.test`);
    return fila ? [[fila, peso] as const] : [];
  });
}
