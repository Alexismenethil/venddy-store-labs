import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Client, Pool } from 'pg';
import { NEGOCIOS_DE_DEMOSTRACION } from '../../prisma/datos-de-demostracion';
import { PERSONAL_DE_DEMOSTRACION } from '../../prisma/personal-de-demostracion';
import { idFijo, sembrar, sembrarNegocio } from '../../prisma/semilla';
import { crearClientePrisma } from '../../src/compartido/infraestructura/prisma';
import { generarHistorial } from './historial-del-ensayo';

export const ARCHIVO_DE_ACCESOS = path.resolve(__dirname, '.ensayo', 'accesos.json');
const URL_POR_DEFECTO =
  'postgresql://venddy_propietario:venddy_local_2026@localhost:5435/venddy_ensayo';
const HOSTS_LOCALES = new Set(['localhost', '127.0.0.1', '[::1]', 'db']);
const STOCK_DEL_ENSAYO = 1_000_000;
const personalActivo = PERSONAL_DE_DEMOSTRACION.filter(
  ({ activo = true, rol }, i, todos) => activo && todos.findIndex((otra) => otra.rol === rol) === i,
);

export interface OpcionesDelEnsayo {
  url: string;
  negocios?: number;
  mesas?: number;
  dias?: number;
  pedidosPorDia?: number;
  demostracion?: boolean;
  prefijo?: string;
  salida?: string;
}

export interface AccesosDelNegocio {
  subdominio: string;
  nombre: string;
  mesas: { nombre: string; token: string }[];
  personal: { id: string; nombre: string; rol: string; pin: string; token: string }[];
  productos: { productoId: string; tamanoId: string; controlado: boolean }[];
}

export function exigirBaseDeEnsayo(url: string): string {
  const { hostname, pathname } = new URL(url);
  const base = pathname.slice(1);
  if (!HOSTS_LOCALES.has(hostname) || !/^[a-z0-9_]+_(?:ensayo|pruebas)$/.test(base))
    throw new Error('El ensayo solo escribe en una base local terminada en _ensayo o _pruebas.');
  return base;
}

export const subdominioDeEnsayo = (n: number, prefijo = 'ensayo') =>
  `${prefijo}-${String(n).padStart(2, '0')}`;

export function tokenDeMesa(subdominio: string, numero: number): string {
  return createHmac('sha256', 'venddy-ensayo')
    .update(`${subdominio}:${numero}`)
    .digest('base64url');
}

export function tokenDeSesion(subdominio: string, nombre: string): string {
  return createHmac('sha256', 'venddy-ensayo')
    .update(`${subdominio}:sesion:${nombre}`)
    .digest('base64url');
}

const resumen = (token: string) => createHash('sha256').update(token).digest('hex');

async function crearBaseSiFalta(url: string, base: string) {
  const mantenimiento = new URL(url);
  mantenimiento.pathname = '/postgres';
  const cliente = new Client({ connectionString: mantenimiento.href });
  await cliente.connect();
  try {
    const { rowCount } = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      base,
    ]);
    if (!rowCount) await cliente.query(`CREATE DATABASE "${base}"`);
  } finally {
    await cliente.end();
  }
}

function aplicarEsquema(url: string) {
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: path.resolve(__dirname, '..', '..'),
    env: { ...process.env, DATABASE_URL_PROPIETARIO: url },
    stdio: 'pipe',
  });
}

export async function prepararEnsayo({
  url,
  negocios = 20,
  mesas = 15,
  dias = 30,
  pedidosPorDia = 120,
  demostracion = true,
  prefijo = 'ensayo',
  salida = ARCHIVO_DE_ACCESOS,
}: OpcionesDelEnsayo) {
  const base = exigirBaseDeEnsayo(url);
  const inicio = Date.now();
  await crearBaseSiFalta(url, base);
  aplicarEsquema(url);
  const pool = new Pool({ connectionString: url, max: 2 });
  const prisma = crearClientePrisma(pool);
  const accesos: AccesosDelNegocio[] = [];
  let pedidos = 0;
  try {
    if (!/^[a-z]+$/.test(prefijo)) throw new Error('El prefijo solo admite letras minúsculas.');
    await prisma.$executeRaw`DELETE FROM negocios WHERE subdominio ~ ${`^${prefijo}-[0-9]{2}$`}`;
    if (demostracion) await sembrar(prisma);
    for (let n = 1; n <= negocios; n++) {
      const modelo = NEGOCIOS_DE_DEMOSTRACION[n % NEGOCIOS_DE_DEMOSTRACION.length];
      if (!modelo) throw new Error('Falta un negocio de demostración para copiar.');
      const subdominio = subdominioDeEnsayo(n, prefijo);
      const nombre = `${prefijo.charAt(0).toUpperCase()}${prefijo.slice(1)} ${String(n).padStart(2, '0')}`;
      const negocioId = idFijo(`negocio:${subdominio}`);
      const id = (clave: string) => idFijo(`${subdominio}:${clave}`);
      const mesasDelNegocio = Array.from({ length: mesas }, (_, i) => ({
        id: id(`mesa:${i + 1}`),
        nombre: `Mesa ${i + 1}`,
        token: tokenDeMesa(subdominio, i + 1),
      }));
      const cajero = PERSONAL_DE_DEMOSTRACION.find(({ rol }) => rol === 'caja');
      if (!cajero) throw new Error('Falta la caja en el personal de demostración.');
      pedidos += await prisma.$transaction(
        async (tx) => {
          const controlados = new Set(modelo.existencias.map(({ producto }) => producto));
          await sembrarNegocio(tx, {
            ...modelo,
            subdominio,
            nombre,
            secciones: modelo.secciones.map((seccion) => ({
              ...seccion,
              productos: seccion.productos.map((producto) =>
                controlados.has(producto.clave) ? { ...producto, disponible: true } : producto,
              ),
            })),
            existencias: modelo.existencias.map((e) => ({ ...e, cantidad: STOCK_DEL_ENSAYO })),
          });
          await tx.mesa.createMany({
            data: mesasDelNegocio.map(({ id: mesaId, nombre, token }) => ({
              id: mesaId,
              negocioId,
              nombre,
              tokenResumen: resumen(token),
            })),
          });
          await tx.sesionDePersonal.createMany({
            data: personalActivo.map(({ nombre }) => ({
              negocioId,
              personalId: id(`personal:${nombre}`),
              tokenResumen: resumen(tokenDeSesion(subdominio, nombre)),
              venceEn: new Date(Date.now() + 7 * 24 * 3_600_000),
            })),
          });
          const cajeroId = id(`personal:${cajero.nombre}`);
          await tx.turnoDeCaja.create({
            data: { negocioId, aperturaPorId: cajeroId, fondoCentimos: 20_000 },
          });
          return generarHistorial(tx, {
            negocioId,
            dias,
            pedidosPorDia,
            mesas: mesasDelNegocio,
            cajero: { id: cajeroId, nombre: cajero.nombre },
          });
        },
        { timeout: 300_000, maxWait: 10_000 },
      );
      const productos = await prisma.$queryRaw<AccesosDelNegocio['productos']>`
        SELECT t.producto_id AS "productoId", t.id AS "tamanoId",
          EXISTS (SELECT 1 FROM existencias e WHERE e.producto_id = t.producto_id) AS controlado
        FROM tamanos t JOIN productos p ON p.id = t.producto_id
        WHERE t.negocio_id = ${negocioId}::uuid AND t.sabores_maximos = 0 AND p.disponible
        ORDER BY p.orden, t.orden`;
      accesos.push({
        subdominio,
        nombre,
        mesas: mesasDelNegocio.map(({ nombre, token }) => ({ nombre, token })),
        personal: personalActivo.map(({ nombre, rol, pin }) => ({
          id: id(`personal:${nombre}`),
          nombre,
          rol,
          pin,
          token: tokenDeSesion(subdominio, nombre),
        })),
        productos,
      });
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
  await mkdir(path.dirname(salida), { recursive: true });
  await writeFile(salida, `${JSON.stringify({ negocios: accesos }, null, 2)}\n`);
  return { negocios, mesas: negocios * mesas, pedidos, segundos: (Date.now() - inicio) / 1000 };
}

if (require.main === module) {
  const numero = (nombre: string) =>
    process.env[nombre] ? Number(process.env[nombre]) : undefined;
  prepararEnsayo({
    url: process.env.DATABASE_URL_ENSAYO_PROPIETARIO ?? URL_POR_DEFECTO,
    negocios: numero('ENSAYO_NEGOCIOS'),
    mesas: numero('ENSAYO_MESAS'),
    dias: numero('ENSAYO_DIAS'),
    pedidosPorDia: numero('ENSAYO_PEDIDOS_POR_DIA'),
  })
    .then((resumen) => console.info(`Ensayo preparado: ${JSON.stringify(resumen)}`))
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
}
