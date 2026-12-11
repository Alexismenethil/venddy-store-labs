export const FORMATO_DE_SUBDOMINIO = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;

export const esSubdominioValido = (valor: string) => FORMATO_DE_SUBDOMINIO.test(valor);

export const SUBDOMINIOS_RESERVADOS = [
  'www',
  'api',
  'app',
  'admin',
  'plataforma',
  'soporte',
  'ayuda',
  'correo',
  'mail',
  'estado',
  'docs',
  'cdn',
];

export const esSubdominioReservado = (valor: string) => SUBDOMINIOS_RESERVADOS.includes(valor);
