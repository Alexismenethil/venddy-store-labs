import { type NextRequest, NextResponse } from 'next/server';
import { extraerSubdominio } from '@/lib/subdominio';

export function proxy(solicitud: NextRequest) {
  if (solicitud.nextUrl.pathname !== '/') return NextResponse.next();

  const subdominio = extraerSubdominio(
    solicitud.headers.get('host') ?? '',
    process.env.DOMINIO_RAIZ ?? 'localhost',
  );
  if (!subdominio) return NextResponse.next();

  const destino = solicitud.nextUrl.clone();
  destino.pathname = `/carta/${subdominio}`;
  return NextResponse.rewrite(destino);
}

export const config = { matcher: '/' };
