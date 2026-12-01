import { ErrorDeDominio } from '../../../compartido/dominio/errores';

export type Consumo = 'mesa' | 'llevar';

export function nombreDelCliente(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

export interface LineaSolicitada {
  productoId: string;
  tamanoId: string;
  cantidad: number;
  saborIds: string[];
  toppingIds: string[];
  nota: string;
}

export interface OpcionDePedido {
  id: string;
  nombre: string;
}

interface ProductoParaPedido extends OpcionDePedido {
  disponible: boolean;
  tamanos: (OpcionDePedido & {
    disponible: boolean;
    saboresMaximos: number;
    precioCentimos: number;
  })[];
  sabores: (OpcionDePedido & { disponible: boolean })[];
  toppings: (OpcionDePedido & { disponible: boolean; incluido: boolean; precioCentimos: number })[];
}

export interface LineaDePedido {
  indice: number;
  productoId: string;
  producto: string;
  tamanoId: string;
  tamano: string;
  cantidad: number;
  nota: string;
  precioUnitarioCentimos: number;
  subtotalCentimos: number;
  sabores: OpcionDePedido[];
  toppings: (OpcionDePedido & { incluido: boolean; precioCentimos: number })[];
}

export interface LineaRechazada {
  indice: number;
  motivo:
    | 'producto-no-disponible'
    | 'tamano-no-disponible'
    | 'sabores-fuera-de-rango'
    | 'opcion-no-disponible'
    | 'stock-insuficiente';
}

export class PedidoRechazado extends ErrorDeDominio {
  constructor(readonly lineas: LineaRechazada[]) {
    super(
      'regla-incumplida',
      'pedido-rechazado',
      'Una o más líneas del pedido no se pueden atender.',
    );
  }
}

export class Pedido {
  private constructor(
    readonly lineas: LineaDePedido[],
    readonly totalCentimos: number,
  ) {}

  static crear(
    solicitadas: LineaSolicitada[],
    oferta: ReadonlyMap<string, ProductoParaPedido>,
  ): Pedido {
    const lineas: LineaDePedido[] = [];
    const rechazos: LineaRechazada[] = [];
    for (const [indice, solicitud] of solicitadas.entries()) {
      const linea = prepararLinea(solicitud, indice, oferta.get(solicitud.productoId));
      if ('motivo' in linea) rechazos.push(linea);
      else lineas.push(linea);
    }
    if (rechazos.length) throw new PedidoRechazado(rechazos);
    return new Pedido(
      lineas,
      lineas.reduce((total, linea) => total + linea.subtotalCentimos, 0),
    );
  }
}

function prepararLinea(
  solicitud: LineaSolicitada,
  indice: number,
  producto?: ProductoParaPedido,
): LineaDePedido | LineaRechazada {
  const { tamanoId, saborIds, toppingIds, cantidad, nota } = solicitud;
  if (!producto?.disponible) return { indice, motivo: 'producto-no-disponible' };

  const tamano = producto.tamanos.find(({ id, disponible }) => id === tamanoId && disponible);
  if (!tamano) return { indice, motivo: 'tamano-no-disponible' };
  const minimo = tamano.saboresMaximos > 0 ? 1 : 0;
  if (
    saborIds.length < minimo ||
    saborIds.length > tamano.saboresMaximos ||
    new Set(saborIds).size !== saborIds.length
  ) {
    return { indice, motivo: 'sabores-fuera-de-rango' };
  }

  const sabores = producto.sabores.filter(
    ({ id, disponible }) => disponible && saborIds.includes(id),
  );
  const extras = producto.toppings.filter(
    ({ id, disponible, incluido }) => disponible && !incluido && toppingIds.includes(id),
  );
  const incluidos = producto.toppings.filter(({ disponible, incluido }) => disponible && incluido);
  if (sabores.length !== saborIds.length || extras.length !== toppingIds.length) {
    return { indice, motivo: 'opcion-no-disponible' };
  }

  const precioUnitarioCentimos = extras.reduce(
    (total, extra) => total + extra.precioCentimos,
    tamano.precioCentimos,
  );
  return {
    indice,
    productoId: producto.id,
    producto: producto.nombre,
    tamanoId,
    tamano: tamano.nombre,
    cantidad,
    nota,
    precioUnitarioCentimos,
    subtotalCentimos: cantidad * precioUnitarioCentimos,
    sabores: sabores.map(({ id, nombre }) => ({ id, nombre })),
    toppings: [...incluidos, ...extras].map(({ id, nombre, incluido, precioCentimos }) => ({
      id,
      nombre,
      incluido,
      precioCentimos: incluido ? 0 : precioCentimos,
    })),
  };
}
