import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/esquema',
  migrations: {
    path: 'prisma/cambios-de-esquema',
    seed: 'tsx prisma/semilla.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL_PROPIETARIO,
  },
});
