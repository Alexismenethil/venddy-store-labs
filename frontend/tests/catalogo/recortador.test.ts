import { encuadre, exportarRecorte } from '@/componentes/catalogo/recorte';

test('Foto recortada antes de subir', async () => {
  const foto = { naturalWidth: 1200, naturalHeight: 800 } as HTMLImageElement;
  const drawImage = jest.fn();
  const lienzo = document.createElement('canvas');
  Object.defineProperty(lienzo, 'getContext', { value: () => ({ drawImage }) });
  Object.defineProperty(lienzo, 'toBlob', {
    value: jest.fn((resultado, mime) => {
      resultado(
        new Blob(['recorte'], { type: mime === 'image/webp' ? 'image/png' : 'image/jpeg' }),
      );
    }),
  });
  const cuadro = encuadre(1200, 800, 4 / 5, 1, { x: 0, y: 0 });
  expect(cuadro).toMatchObject({ ancho: 640, alto: 800, x: 280, y: 0 });
  const recortada = await exportarRecorte(foto, 'producto', 1, { x: 0, y: 0 }, lienzo);
  expect(drawImage).toHaveBeenCalledWith(foto, 280, 0, 640, 800, 0, 0, 1200, 1500);
  expect(recortada.type).toBe('image/jpeg');
});
