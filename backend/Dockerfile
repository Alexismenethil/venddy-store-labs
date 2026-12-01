FROM node:26.13.1-alpine3.24 AS base
WORKDIR /app

FROM base AS dependencias
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

FROM dependencias AS compilacion
COPY tsconfig.json tsconfig.build.json prisma.config.ts ./
COPY prisma ./prisma
COPY src ./src
RUN npm run build

FROM base AS produccion
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=compilacion /app/dist ./dist
COPY openapi ./openapi
RUN mkdir /app/fotos-locales && chown node:node /app/fotos-locales
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT:-4000}/salud/en-vivo" || exit 1
CMD ["node", "--enable-source-maps", "dist/servidor.js"]
