import type { NextConfig } from 'next';

const configuracion: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { qualities: [60, 75] },
  poweredByHeader: false,
};

export default configuracion;
