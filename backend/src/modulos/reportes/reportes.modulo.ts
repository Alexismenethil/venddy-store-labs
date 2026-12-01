import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { VentasDelPeriodo } from '../caja';
import type { ProductosVendidos } from '../pedidos';
import { ConsultarReporteDeVentas } from './aplicacion/consultar-reporte-de-ventas.caso-uso';
import { type ProteccionDeReportes, rutasDeReportes } from './presentacion/reportes.rutas';

export function crearModuloReportes(
  prisma: ClientePrisma,
  ventas: VentasDelPeriodo,
  vendidos: ProductosVendidos,
  proteccion: ProteccionDeReportes,
) {
  return rutasDeReportes(
    new ConsultarReporteDeVentas(new UnidadDeTrabajoPrisma(prisma, true), ventas, vendidos),
    proteccion,
  );
}
