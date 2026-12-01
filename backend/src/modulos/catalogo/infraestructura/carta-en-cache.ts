import type { DatosDeCarta, RepositorioDeCarta } from '../dominio/carta/carta';

export interface OpcionesDeCache {
  ttlMs: number;
  maximo?: number;
  ahora?: () => number;
}

interface Entrada {
  lectura: Promise<DatosDeCarta>;
  venceEn: number;
}

export class CartaEnCache implements RepositorioDeCarta {
  private readonly entradas = new Map<string, Entrada>();
  private readonly maximo: number;
  private readonly ahora: () => number;

  constructor(
    private readonly origen: RepositorioDeCarta,
    private readonly opciones: OpcionesDeCache,
  ) {
    this.maximo = opciones.maximo ?? 1_000;
    this.ahora = opciones.ahora ?? Date.now;
  }

  leer(negocioId: string): Promise<DatosDeCarta> {
    if (this.opciones.ttlMs === 0) return this.origen.leer(negocioId);

    const inicio = this.ahora();
    const vigente = this.entradas.get(negocioId);
    if (vigente && inicio < vigente.venceEn) return vigente.lectura;

    const entrada: Entrada = {
      lectura: this.origen.leer(negocioId),
      venceEn: inicio + this.opciones.ttlMs,
    };
    this.entradas.delete(negocioId);
    this.entradas.set(negocioId, entrada);
    this.descartarExcedente();
    entrada.lectura.catch(() => {
      if (this.entradas.get(negocioId) === entrada) this.entradas.delete(negocioId);
    });
    return entrada.lectura;
  }

  invalidar(negocioId: string): void {
    this.entradas.delete(negocioId);
  }

  private descartarExcedente(): void {
    for (const negocioId of this.entradas.keys()) {
      if (this.entradas.size <= this.maximo) return;
      this.entradas.delete(negocioId);
    }
  }
}
