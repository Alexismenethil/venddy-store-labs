export type TipoDeRecorte = 'producto' | 'sabor' | 'fondo';
export interface Punto {
  x: number;
  y: number;
}

const medida = { producto: [1200, 1500], sabor: [480, 480] } as const;

export function encuadre(
  ancho: number,
  alto: number,
  proporcion: number,
  zoom: number,
  desplazamiento: Punto,
) {
  const anchoVisible = Math.min(ancho, alto * proporcion) / zoom;
  const altoVisible = anchoVisible / proporcion;
  const origen = (total: number, ventana: number, eje: number) =>
    Math.max(0, Math.min(total - ventana, (total - ventana) / 2 - eje * ventana));
  return {
    x: origen(ancho, anchoVisible, desplazamiento.x),
    y: origen(alto, altoVisible, desplazamiento.y),
    ancho: anchoVisible,
    alto: altoVisible,
  };
}

export async function exportarRecorte(
  imagen: HTMLImageElement,
  tipo: TipoDeRecorte,
  zoom: number,
  desplazamiento: Punto,
  lienzo = document.createElement('canvas'),
) {
  const { naturalWidth, naturalHeight } = imagen;
  const escala = Math.min(1, 1600 / Math.max(naturalWidth, naturalHeight));
  const [ancho, alto] =
    tipo === 'fondo'
      ? [Math.round(naturalWidth * escala), Math.round(naturalHeight * escala)]
      : medida[tipo];
  const cuadro =
    tipo === 'fondo'
      ? { x: 0, y: 0, ancho: naturalWidth, alto: naturalHeight }
      : encuadre(naturalWidth, naturalHeight, ancho / alto, zoom, desplazamiento);
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext('2d');
  if (!pincel) throw new Error('No se pudo preparar la foto.');
  pincel.drawImage(imagen, cuadro.x, cuadro.y, cuadro.ancho, cuadro.alto, 0, 0, ancho, alto);
  const codificar = (tipo: string, calidad: number) =>
    new Promise<Blob | null>((res) => lienzo.toBlob(res, tipo, calidad));
  const webp = await codificar('image/webp', 0.8);
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await codificar('image/jpeg', 0.8);
  if (jpeg?.type === 'image/jpeg') return jpeg;
  throw new Error('No se pudo convertir la foto. Prueba con otra imagen.');
}
