import type { Resumidor } from '../../../compartido/aplicacion/credenciales';
import type { UnidadDeTrabajo } from '../../../compartido/aplicacion/unidad-de-trabajo';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { type AjusteDeExistencia, deltaDelAjuste, huellaDelAjuste } from '../dominio/ajuste';
import type { ActivacionDeStock, OperadorDeStock, RepositorioDeInventario } from './puertos';

function inexistente(): never {
  throw new ErrorDeDominio(
    'no-encontrado',
    'existencia-no-encontrada',
    'La existencia no está disponible.',
  );
}

export class AdministrarExistencias {
  constructor(
    private readonly trabajo: UnidadDeTrabajo,
    private readonly inventario: RepositorioDeInventario,
    private readonly resumidor: Resumidor,
    private readonly invalidarCarta: (negocioId: string) => void,
  ) {}

  listar(negocioId: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => ({
      existencias: await this.inventario.listar(tx),
    }));
  }

  async activar({ negocioId, persona }: OperadorDeStock, datos: ActivacionDeStock) {
    const existencia = await this.trabajo.ejecutar(negocioId, async (tx) => {
      const nueva = await this.inventario.activar(tx, negocioId, datos);
      if (!nueva)
        throw new ErrorDeDominio(
          'conflicto',
          'stock-ya-controlado',
          'Este artículo ya tiene stock controlado.',
        );
      await this.inventario.registrar(tx, {
        negocioId,
        existenciaId: nueva.id,
        cantidad: nueva.delta,
        motivo: 'conteo',
        autor: persona.nombre,
        nota: '',
      });
      return (await this.inventario.buscar(tx, nueva.id)) ?? inexistente();
    });
    this.invalidarCarta(negocioId);
    return existencia;
  }

  async desactivar(negocioId: string, id: string) {
    await this.trabajo.ejecutar(negocioId, async (tx) => {
      if (!(await this.inventario.desactivar(tx, id))) inexistente();
    });
    this.invalidarCarta(negocioId);
  }

  async ajustar(
    { negocioId, persona }: OperadorDeStock,
    id: string,
    clave: string,
    datos: AjusteDeExistencia,
  ) {
    const huella = huellaDelAjuste(id, datos, (valor) => this.resumidor.resumir(valor));
    const resultado = await this.trabajo.ejecutar(negocioId, async (tx) => {
      // Serializa el mismo identificador incluso si lo usan para dos artículos distintos.
      await this.inventario.bloquearClave(tx, negocioId, clave);
      const existencia = (await this.inventario.bloquear(tx, id)) ?? inexistente();
      const anterior = await this.inventario.buscarPorClave(tx, clave);
      if (anterior) {
        if (anterior.huella !== huella)
          throw new ErrorDeDominio(
            'conflicto',
            'clave-de-idempotencia-reutilizada',
            'La clave corresponde a otro ajuste.',
          );
        return { nuevo: false, cantidad: existencia.cantidad, movimiento: anterior.movimiento };
      }
      const delta = deltaDelAjuste(existencia.cantidad, datos);
      const cantidad = existencia.cantidad + delta;
      await this.inventario.cambiarCantidad(tx, id, cantidad);
      const movimiento = await this.inventario.registrar(tx, {
        negocioId,
        existenciaId: id,
        cantidad: delta,
        motivo: datos.tipo,
        autor: persona.nombre,
        nota: datos.nota ?? '',
        clave,
        huella,
      });
      return { nuevo: true, cantidad, movimiento };
    });
    if (resultado.nuevo) this.invalidarCarta(negocioId);
    return resultado;
  }

  consultarHistorial(negocioId: string, id: string, antes?: string) {
    return this.trabajo.ejecutar(negocioId, async (tx) => {
      if (!(await this.inventario.buscar(tx, id))) inexistente();
      const movimientos = await this.inventario.historial(tx, id, antes);
      const pagina = movimientos.slice(0, 50);
      return {
        movimientos: pagina,
        antes: movimientos.length > 50 ? (pagina.at(-1)?.id ?? null) : null,
      };
    });
  }
}
