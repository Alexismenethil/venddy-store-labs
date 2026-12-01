import type { NextConfig } from 'next';

const fotos = new URL(process.env.URL_PUBLICA_DE_FOTOS ?? 'http://localhost:4000/fotos');

const configuracion: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [60, 75],
    dangerouslyAllowLocalIP: ['localhost', '127.0.0.1', '[::1]'].includes(fotos.hostname),
    maximumRedirects: 0,
    remotePatterns: [new URL(`${fotos.pathname.replace(/\/$/, '')}/**`, fotos.origin)],
  },
  poweredByHeader: false,
};

export default configuracion;
