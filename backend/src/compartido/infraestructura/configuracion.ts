import { z } from 'zod';

const SECRETO_LOCAL = 'venddy-seguimiento-local-solo-demostracion';

const esquema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65_535).default(4000),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    ORIGEN_WEB: z.url({ protocol: /^https?$/ }).default('http://localhost:3000'),
    NIVEL_BITACORA: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    LIMITE_POR_MINUTO: z.coerce.number().int().positive().default(600),
    PROXIES_CONFIABLES: z.coerce.number().int().min(0).default(0),
    CONEXIONES_MAXIMAS: z.coerce.number().int().positive().default(10),
    DIRECTORIO_DE_FOTOS: z.string().min(1).default('./fotos-locales'),
    URL_PUBLICA_DE_FOTOS: z.url({ protocol: /^https?$/ }).default('http://localhost:4000/fotos'),
    CARTA_TTL_MS: z.coerce.number().int().min(0).max(20_000).default(20_000),
    SECRETO_DE_SEGUIMIENTO: z.string().min(32).optional(),
    PEDIDOS_POR_MINUTO_POR_MESA: z.coerce.number().int().positive().default(10),
    PLAZO_CIERRE_MS: z.coerce.number().int().positive().default(10_000),
    GOOGLE_CLIENT_ID: z
      .string()
      .regex(/^[\w.-]+\.apps\.googleusercontent\.com$/)
      .optional(),
    OPERADORES_DE_PLATAFORMA: z
      .string()
      .default('')
      .transform((lista) =>
        lista.trim()
          ? [...new Set(lista.split(',').map((correo) => correo.trim().toLowerCase()))]
          : [],
      )
      .pipe(z.array(z.email().max(254))),
    GEMINI_API_KEY: z.string().min(20).optional(),
    GEMINI_MODELO: z
      .string()
      .regex(/^[\w.-]+$/)
      .optional(),
    RESEND_API_KEY: z.string().min(10).optional(),
    CORREO_REMITENTE: z.string().min(3).max(200).optional(),
  })
  .refine(
    (valores) => valores.NODE_ENV !== 'production' || valores.SECRETO_DE_SEGUIMIENTO !== undefined,
    {
      path: ['SECRETO_DE_SEGUIMIENTO'],
    },
  );

export type Entorno = z.infer<typeof esquema>['NODE_ENV'];

export interface Configuracion {
  entorno: Entorno;
  puerto: number;
  urlBaseDeDatos: string;
  origenWeb: string;
  nivelBitacora: string;
  limitePorMinuto: number;
  proxiesConfiables: number;
  conexionesMaximas: number;
  cartaTtlMs: number;
  directorioDeFotos: string;
  urlPublicaDeFotos: string;
  plazoCierreMs: number;
  secretoDeSeguimiento: string;
  pedidosPorMinutoPorMesa: number;
  googleClientId?: string;
  cuentasLocales: boolean;
  operadoresDePlataforma: string[];
  geminiClave?: string;
  geminiModelo?: string;
  iaDeDemostracion: boolean;
  resendClave?: string;
  correoRemitente?: string;
}

export class ConfiguracionInvalida extends Error {
  override readonly name = 'ConfiguracionInvalida';
}

export function leerConfiguracion(variables: NodeJS.ProcessEnv): Configuracion {
  const resultado = esquema.safeParse(variables);
  if (!resultado.success) {
    const nombres = new Set(resultado.error.issues.map((problema) => String(problema.path[0])));
    throw new ConfiguracionInvalida(`Configuración inválida. Revisa: ${[...nombres].join(', ')}.`);
  }

  const valores = resultado.data;
  return {
    entorno: valores.NODE_ENV,
    puerto: valores.PORT,
    urlBaseDeDatos: valores.DATABASE_URL,
    origenWeb: valores.ORIGEN_WEB,
    nivelBitacora: valores.NIVEL_BITACORA,
    limitePorMinuto: valores.LIMITE_POR_MINUTO,
    proxiesConfiables: valores.PROXIES_CONFIABLES,
    conexionesMaximas: valores.CONEXIONES_MAXIMAS,
    cartaTtlMs: valores.CARTA_TTL_MS,
    directorioDeFotos: valores.DIRECTORIO_DE_FOTOS,
    urlPublicaDeFotos: valores.URL_PUBLICA_DE_FOTOS,
    plazoCierreMs: valores.PLAZO_CIERRE_MS,
    secretoDeSeguimiento: valores.SECRETO_DE_SEGUIMIENTO ?? SECRETO_LOCAL,
    pedidosPorMinutoPorMesa: valores.PEDIDOS_POR_MINUTO_POR_MESA,
    googleClientId: valores.GOOGLE_CLIENT_ID,
    cuentasLocales: !valores.GOOGLE_CLIENT_ID && valores.NODE_ENV !== 'production',
    operadoresDePlataforma: valores.OPERADORES_DE_PLATAFORMA,
    geminiClave: valores.GEMINI_API_KEY,
    geminiModelo: valores.GEMINI_MODELO,
    iaDeDemostracion: !valores.GEMINI_API_KEY && valores.NODE_ENV !== 'production',
    resendClave: valores.RESEND_API_KEY,
    correoRemitente: valores.CORREO_REMITENTE,
  };
}
