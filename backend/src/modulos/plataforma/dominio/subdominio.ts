export const FORMATO_DE_SUBDOMINIO = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;

export const esSubdominioValido = (valor: string) => FORMATO_DE_SUBDOMINIO.test(valor);
