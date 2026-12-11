import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { VentasDelPeriodo } from '../caja';
import type { ProductosVendidos } from '../pedidos';
import { ConsultarReporteDeVentas } from './aplicacion/consultar-reporte-de-ventas.caso-uso';
import type { LectorDeVentas } from './aplicacion/lector-de-ventas';
import { type ProteccionDeReportes, rutasDeReportes } from './presentacion/reportes.rutas';

export function crearModuloReportes(
  prisma: ClientePrisma,
  ventas: VentasDelPeriodo,
  vendidos: ProductosVendidos,
  proteccion: ProteccionDeReportes,
  lector: LectorDeVentas,
) {
  return rutasDeReportes(
    new ConsultarReporteDeVentas(new UnidadDeTrabajoPrisma(prisma, true), ventas, vendidos),
    proteccion,
    lector,
  );
}
