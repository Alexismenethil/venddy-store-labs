export interface ProductoDeCarta {
  id: string;
  nombre: string;
  descripcion?: string;
  precioCentimos: number;
  foto?: string;
  disponible: boolean;
}

export interface SeccionDeCarta {
  id: string;
  nombre: string;
  productos: ProductoDeCarta[];
}
