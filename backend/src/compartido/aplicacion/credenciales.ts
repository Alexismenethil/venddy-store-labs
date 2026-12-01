export interface Resumidor {
  resumir(texto: string): string;
}

export interface GeneradorDeTokens {
  generar(): string;
}
