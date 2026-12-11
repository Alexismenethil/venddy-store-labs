import { type NextRequest, NextResponse } from 'next/server';
import { esDominioRaiz, extraerSubdominio } from '@/lib/subdominio';

export function proxy(solicitud: NextRequest) {
  const ruta = solicitud.nextUrl.pathname;
  const host = solicitud.headers.get('host') ?? '';
  const dominioRaiz = process.env.DOMINIO_RAIZ ?? 'localhost';
  if (ruta === '/plataforma' || ruta === '/crear') {
    return esDominioRaiz(host, dominioRaiz)
      ? NextResponse.next()
      : new NextResponse(null, { status: 404 });
  }
  if (ruta !== '/' && ruta !== '/personal') return NextResponse.next();

  const subdominio = extraerSubdominio(host, dominioRaiz);
  if (!subdominio) return NextResponse.next();

  const destino = solicitud.nextUrl.clone();
  destino.pathname = ruta === '/personal' ? `/personal/${subdominio}` : `/carta/${subdominio}`;
  return NextResponse.rewrite(destino);
}

export const config = { matcher: ['/', '/personal', '/plataforma', '/crear'] };
