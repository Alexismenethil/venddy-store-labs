export function unirClases(...clases: (string | false | undefined)[]): string {
  return clases.filter(Boolean).join(' ');
}
