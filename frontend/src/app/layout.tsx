import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { variablesDeFuentes } from './fuentes';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Venddy Store', template: '%s · Venddy Store' },
  description: 'Carta QR, pedidos, cocina y caja para negocios de comida.',
};

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE" className={variablesDeFuentes}>
      <body>{children}</body>
    </html>
  );
}
