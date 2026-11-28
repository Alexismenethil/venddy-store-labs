import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseSync } from '@swc/core';

export interface Violacion {
  archivo: string;
  importacion?: string;
  regla: string;
}

const CAPAS = ['dominio', 'aplicacion', 'infraestructura', 'presentacion'] as const;
type Capa = (typeof CAPAS)[number];

const CAPAS_PERMITIDAS: Record<Capa, readonly Capa[]> = {
  dominio: ['dominio'],
  aplicacion: ['dominio', 'aplicacion'],
  infraestructura: ['dominio', 'aplicacion', 'infraestructura'],
  presentacion: ['dominio', 'aplicacion', 'presentacion'],
};

const CLIENTE_DE_BASE = /^(pg|pg-[\w-]+|@prisma\/.+)$/;
const RAICES_DE_COMPOSICION = new Set(['app.ts', 'servidor.ts']);
const COMPARTIDO = 'compartido';

type Ubicacion =
  | { tipo: 'capa'; ambito: string; capa: Capa }
  | { tipo: 'indice'; ambito: string }
  | { tipo: 'composicion'; ambito: string }
  | { tipo: 'generado' }
  | { tipo: 'fuera' };

interface Nodo {
  type?: string;
  [clave: string]: unknown;
}

const esCapa = (valor: string | undefined): valor is Capa => CAPAS.includes(valor as Capa);
const esModulo = (ambito: string) => ambito.startsWith('modulos/');
const esNodo = (valor: unknown): valor is Nodo => typeof valor === 'object' && valor !== null;

export function revisarArquitectura(raizSrc: string, maximoDeLineas = 300): Violacion[] {
  const violaciones: Violacion[] = [];
  for (const absoluto of listarCodigo(raizSrc)) {
    const archivo = relativa(raizSrc, absoluto);
    const origen = ubicar(archivo);
    if (origen.tipo === 'generado') continue;

    const codigo = readFileSync(absoluto, 'utf8');
    const lineas = codigo.replace(/\n$/, '').split('\n').length;
    if (lineas > maximoDeLineas) {
      violaciones.push({
        archivo,
        regla: `Archivo de ${lineas} líneas; el máximo es ${maximoDeLineas}`,
      });
    }
    if (origen.tipo === 'fuera') {
      violaciones.push({ archivo, regla: 'El archivo está fuera de un módulo o de una capa' });
      continue;
    }

    for (const importacion of leerImportaciones(codigo)) {
      const regla = evaluar(origen, destinoDe(raizSrc, absoluto, importacion));
      if (regla) violaciones.push({ archivo, importacion, regla });
    }
  }
  return violaciones;
}

type Origen = Extract<Ubicacion, { ambito: string }>;
type Destino = Ubicacion | { tipo: 'paquete'; nombre: string };

function evaluar(origen: Origen, destino: Destino): string | undefined {
  if (destino.tipo === 'paquete' || destino.tipo === 'generado') {
    const esBase = destino.tipo === 'generado' || CLIENTE_DE_BASE.test(destino.nombre);
    if (origen.tipo === 'indice') return 'El índice solo expone dominio y aplicación';
    if (origen.tipo !== 'capa') return undefined;
    if (origen.capa === 'dominio' || origen.capa === 'aplicacion') {
      return 'El núcleo no importa paquetes externos';
    }
    if (origen.capa === 'presentacion' && esBase)
      return 'Presentación no accede a la base de datos';
    return undefined;
  }
  if (destino.tipo === 'fuera') return 'Importa un archivo fuera de la estructura';

  if (origen.ambito === COMPARTIDO && esModulo(destino.ambito)) {
    return 'Compartido no depende de los módulos';
  }
  const otroModulo = esModulo(destino.ambito) && destino.ambito !== origen.ambito;
  if (otroModulo && destino.tipo !== 'indice' && origen.ambito !== 'raiz') {
    return 'Un módulo usa a otro solo por su índice';
  }

  switch (origen.tipo) {
    case 'composicion':
      if (origen.ambito === 'raiz' && destino.tipo === 'capa' && esModulo(destino.ambito)) {
        return 'La raíz usa los módulos por su índice o su composición';
      }
      return undefined;
    case 'indice':
      return destino.tipo === 'capa' &&
        destino.ambito === origen.ambito &&
        (destino.capa === 'dominio' || destino.capa === 'aplicacion')
        ? undefined
        : 'El índice solo expone dominio y aplicación';
    case 'capa':
      if (otroModulo) {
        return origen.capa === 'aplicacion' ? undefined : 'Solo aplicación usa otros módulos';
      }
      if (destino.tipo !== 'capa') return `${origen.capa} no importa la composición`;
      return CAPAS_PERMITIDAS[origen.capa].includes(destino.capa)
        ? undefined
        : `${origen.capa} no puede importar ${destino.capa}`;
  }
}

function destinoDe(raizSrc: string, archivo: string, importacion: string): Destino {
  if (!importacion.startsWith('.')) return { tipo: 'paquete', nombre: importacion };
  const base = path.resolve(path.dirname(archivo), importacion);
  const resuelto =
    [`${base}.ts`, path.join(base, 'index.ts'), base].find((ruta) => existsSync(ruta)) ??
    `${base}.ts`;
  const destino = relativa(raizSrc, resuelto);
  return destino.startsWith('..') ? { tipo: 'paquete', nombre: importacion } : ubicar(destino);
}

function ubicar(archivo: string): Ubicacion {
  const [primera, segunda, tercera] = archivo.split('/');
  const partes = archivo.split('/').length;
  if (primera === 'generated') return { tipo: 'generado' };
  if (partes === 1 && primera && RAICES_DE_COMPOSICION.has(primera)) {
    return { tipo: 'composicion', ambito: 'raiz' };
  }
  if (primera === COMPARTIDO && partes > 2 && esCapa(segunda)) {
    return { tipo: 'capa', ambito: COMPARTIDO, capa: segunda };
  }
  if (primera === 'modulos' && segunda && tercera) {
    const ambito = `modulos/${segunda}`;
    if (partes === 3 && tercera === 'index.ts') return { tipo: 'indice', ambito };
    if (partes === 3 && tercera.endsWith('.modulo.ts')) return { tipo: 'composicion', ambito };
    if (partes > 3 && esCapa(tercera)) return { tipo: 'capa', ambito, capa: tercera };
  }
  return { tipo: 'fuera' };
}

export function leerImportaciones(codigo: string): string[] {
  const encontradas: string[] = [];
  const visitar = (valor: unknown): void => {
    if (Array.isArray(valor)) {
      for (const elemento of valor) visitar(elemento);
      return;
    }
    if (!esNodo(valor)) return;
    const literal = literalDeImportacion(valor);
    if (literal) encontradas.push(literal);
    for (const hijo of Object.values(valor)) visitar(hijo);
  };
  visitar(parseSync(codigo, { syntax: 'typescript' }));
  return encontradas;
}

function literalDeImportacion(nodo: Nodo): string | undefined {
  const texto = (valor: unknown) =>
    esNodo(valor) && valor.type === 'StringLiteral' ? String(valor.value) : undefined;

  switch (nodo.type) {
    case 'ImportDeclaration':
    case 'ExportAllDeclaration':
    case 'ExportNamedDeclaration':
      return texto(nodo.source);
    case 'TsExternalModuleReference':
      return texto(nodo.expression);
    case 'TsImportType':
      return texto(nodo.argument);
    case 'CallExpression': {
      const llamada = nodo.callee;
      const esCarga =
        esNodo(llamada) &&
        (llamada.type === 'Import' ||
          (llamada.type === 'Identifier' && llamada.value === 'require'));
      const [primero] = Array.isArray(nodo.arguments) ? nodo.arguments : [];
      return esCarga && esNodo(primero) ? texto(primero.expression) : undefined;
    }
    default:
      return undefined;
  }
}

function listarCodigo(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((entrada) => entrada.isFile() && entrada.name.endsWith('.ts'))
    .map((entrada) => path.join(entrada.parentPath, entrada.name))
    .sort();
}

function relativa(raiz: string, absoluta: string): string {
  return path.relative(raiz, absoluta).split(path.sep).join('/');
}
