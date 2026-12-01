export function centimosDesdeSoles(texto: string): number | null {
  const valor = texto.trim();
  if (valor.length > 24) return null;
  const partes = /^(?:(\d+)(?:[.,](\d{0,2}))?|[.,](\d{1,2}))$/.exec(valor);
  if (!partes) return null;
  const [, soles, centimos, soloCentimos] = partes;
  const monto = Number(soles ?? 0) * 100 + Number((centimos ?? soloCentimos ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(monto) ? monto : null;
}

export function textoDeSoles(centimos: number) {
  const absoluto = Math.abs(centimos);
  return `${centimos < 0 ? '-' : ''}${Math.floor(absoluto / 100)}.${String(absoluto % 100).padStart(2, '0')}`;
}

export function soles(centimos: number) {
  const [enteros, decimales] = textoDeSoles(Math.abs(centimos)).split('.');
  return `${centimos < 0 ? '−' : ''}S/ ${enteros?.replace(/\B(?=(\d{3})+$)/g, ',')}.${decimales}`;
}
