import { ResumidorSha256 } from '../../compartido/infraestructura/credenciales';
import type { ClientePrisma } from '../../compartido/infraestructura/prisma';
import { UnidadDeTrabajoPrisma } from '../../compartido/infraestructura/unidad-de-trabajo.prisma';
import type { CierreDePedidos, CuentasPorCobrar } from '../pedidos';
import { OperarCobros } from './aplicacion/cobro.casos-de-uso';
import { OperarTurno } from './aplicacion/turno.casos-de-uso';
import { RepositorioDeCobrosPrisma } from './infraestructura/repositorio-de-cobros.prisma';
import { RepositorioDeTurnosPrisma } from './infraestructura/repositorio-de-turnos.prisma';
import { VentasDelPeriodoPrisma } from './infraestructura/ventas-del-periodo.prisma';
import { type ProteccionDeCaja, rutasDeCaja } from './presentacion/caja.rutas';

export function crearModuloCaja(
  prisma: ClientePrisma,
  cuentas: CuentasPorCobrar,
  cierre: CierreDePedidos,
  proteccion: ProteccionDeCaja,
) {
  const trabajo = new UnidadDeTrabajoPrisma(prisma);
  const turnos = new RepositorioDeTurnosPrisma();
  const cobros = new RepositorioDeCobrosPrisma();
  const rutas = rutasDeCaja(
    new OperarTurno(trabajo, turnos),
    new OperarCobros({
      trabajo,
      turnos,
      cobros,
      cuentas,
      cierre,
      resumidor: new ResumidorSha256(),
    }),
    proteccion,
  );
  return { rutas, ventas: new VentasDelPeriodoPrisma() };
}
