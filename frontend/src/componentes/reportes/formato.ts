export const hora = (h: number) => `${String(h).padStart(2, '0')}:00`;

export const comprobantes = (n: number) => `${n} ${n === 1 ? 'comprobante' : 'comprobantes'}`;

export function porcentaje(variacion: number): string {
  const redondo = Math.round(variacion * 100);
  if (redondo === 0) return '0 %';
  return `${redondo > 0 ? '+' : '−'}${Math.abs(redondo)} %`;
}

const recortar = (valor: number, decimales: number) =>
  valor.toFixed(decimales).replace(/\.0+$/, '');

export function cifraCorta(centimos: number): string {
  const soles = centimos / 100;
  if (soles < 1000) return String(Math.round(soles));
  if (soles < 1_000_000) return `${recortar(soles / 1000, soles < 10_000 ? 1 : 0)} mil`;
  return `${recortar(soles / 1_000_000, 1)} M`;
}

export const solesCortos = (centimos: number) => `S/ ${cifraCorta(centimos)}`;

export function marcasDelEje(maximo: number, tramos = 3): number[] {
  if (maximo <= 0) return [0];
  const bruto = maximo / tramos;
  const potencia = Math.max(100, 10 ** Math.floor(Math.log10(bruto)));
  const paso = [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? 10 * potencia;
  return Array.from({ length: Math.ceil(maximo / paso) + 1 }, (_, i) => i * paso);
}

export function horaPico<T extends { hora: number; ventasCentimos: number }>(porHora: T[]) {
  return porHora.reduce<T | null>(
    (pico, h) => (h.ventasCentimos > (pico?.ventasCentimos ?? 0) ? h : pico),
    null,
  );
}
