import { PrismaPg } from '@prisma/adapter-pg';
import type { Pool } from 'pg';
import { PrismaClient } from '../../generated/prisma/client';

export type ClientePrisma = PrismaClient;

export function crearClientePrisma(pool: Pool): ClientePrisma {
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}
