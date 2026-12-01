import type { Transaccion } from '../../../compartido/aplicacion/unidad-de-trabajo';
import type { Estacion, EstadoDeComanda, EstadoDePedido } from '../dominio/comanda';

export interface PersonaDeCocina {
  id: string;
  rol: 'administrador' | 'preparacion' | 'caja';
}

export interface AvisoDeComanda {
  comandaId: string;
  pedidoId: string;
  estacionId: string;
  numero: number;
  estado: EstadoDeComanda;
}

export interface EstacionConfigurada extends Estacion {
  seccionIds: string[];
  personalIds: string[];
}

export interface CambioDeEstacion {
  nombre?: string;
  activa?: boolean;
  seccionIds?: string[];
  personalIds?: string[];
}

export interface RepositorioDeEstaciones {
  preparar(tx: Transaccion, negocioId: string, exclusivo?: boolean): Promise<void>;
  asignaciones(tx: Transaccion, seccionIds: string[]): Promise<Map<string, string>>;
  principal(tx: Transaccion): Promise<Estacion>;
  configurar(tx: Transaccion): Promise<EstacionConfigurada[]>;
  visibles(tx: Transaccion, persona: PersonaDeCocina): Promise<Estacion[]>;
  crear(tx: Transaccion, negocioId: string, nombre: string): Promise<Estacion>;
  cambiar(tx: Transaccion, negocioId: string, id: string, cambio: CambioDeEstacion): Promise<void>;
  tienePendientes(tx: Transaccion, estacionId: string): Promise<boolean>;
  validarPersonal(tx: Transaccion, ids: string[]): Promise<boolean>;
}

export interface LineaDeComanda {
  indice: number;
  cantidad: number;
  producto: string;
  tamano: string;
  sabores: string[];
  extras: string[];
  nota: string;
  foto: string | null;
}

export interface ComandaDelTablero {
  id: string;
  pedidoId: string;
  estacionId: string;
  numero: number;
  mesa: string;
  cliente: string;
  consumo: 'mesa' | 'llevar';
  estado: EstadoDeComanda;
  estadoPedido: EstadoDePedido;
  creadaEn: string;
  vistaEn: string | null;
  listaEn: string | null;
  faltan: string[];
  lineas: LineaDeComanda[];
}

export interface ComandaGuardada {
  id: string;
  pedidoId: string;
  estacionId: string;
  estado: EstadoDeComanda;
  vistaEn: Date | null;
  listaEn: Date | null;
}

export interface PedidoEnCocina {
  id: string;
  numero: number;
  estado: EstadoDePedido;
}

export interface RepositorioDeComandas {
  ahora(tx: Transaccion): Promise<Date>;
  tablero(tx: Transaccion, estaciones: string[], ahora: Date): Promise<ComandaDelTablero[]>;
  encontrar(tx: Transaccion, ids: string[], estaciones: string[]): Promise<ComandaGuardada[]>;
  bloquearPedidos(tx: Transaccion, ids: string[]): Promise<PedidoEnCocina[]>;
  delPedido(tx: Transaccion, id: string): Promise<ComandaGuardada[]>;
  marcarVistas(tx: Transaccion, ids: string[], ahora: Date): Promise<void>;
  cambiar(
    tx: Transaccion,
    id: string,
    destino: Pick<ComandaGuardada, 'estado' | 'vistaEn' | 'listaEn'>,
  ): Promise<ComandaGuardada>;
  cambiarPedido(tx: Transaccion, id: string, estado: EstadoDePedido): Promise<void>;
}
