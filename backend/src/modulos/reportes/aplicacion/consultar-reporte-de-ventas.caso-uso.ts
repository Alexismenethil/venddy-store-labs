import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { mediosDePago, numeroDeNota, type VentasDelPeriodo } from '../../caja';
import type { ProductosVendidos } from '../../pedidos';
import { csvDeVentas } from '../dominio/csv';
import {
  enHoraLocal,
  type Periodo,
  referenciaDe,
  validarPeriodo,
  ZONA_HORARIA,
} from '../dominio/periodo';
import { armarReporte, PRODUCTOS_DEL_RANKING } from '../dominio/reporte';

export class ConsultarReporteDeVentas {
  constructor(
    private readonly lectura: UnidadDeTrabajo,
    private readonly ventas: VentasDelPeriodo,
    private readonly vendidos: ProductosVendidos,
    private readonly hoy: () => string = () => enHoraLocal(new Date()).fecha,
  ) {}

  ejecutar(negocioId: string, solicitud: Periodo) {
    const periodo = validarPeriodo(solicitud, this.hoy());
    const referencia = referenciaDe(periodo);
    const local = { ...periodo, zonaHoraria: ZONA_HORARIA };
    return this.lectura.ejecutar(negocioId, async (tx) =>
      armarReporte({
        periodo,
        mediosDePago,
        referencia,
        ventas: await this.ventas.ventas(tx, local),
        ventasDeLaReferencia: await this.ventas.ventas(tx, {
          ...referencia,
          zonaHoraria: ZONA_HORARIA,
        }),
        medios: await this.ventas.mediosDePago(tx, local),
        turnos: await this.ventas.turnos(tx, local),
        productos: await this.vendidos.productos(tx, local, PRODUCTOS_DEL_RANKING),
        unidades: await this.vendidos.unidades(tx, local),
        anulados: await this.vendidos.anulados(tx, local),
      }),
    );
  }

  exportar(negocioId: string, solicitud: Periodo) {
    const periodo = validarPeriodo(solicitud, this.hoy());
    return this.lectura.ejecutar(negocioId, async (tx) =>
      csvDeVentas(await this.ventas.comprobantes(tx, { ...periodo, zonaHoraria: ZONA_HORARIA }), {
        medios: mediosDePago,
        nota: numeroDeNota,
      }),
    );
  }
}
