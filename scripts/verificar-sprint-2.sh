#!/usr/bin/env bash
set -uo pipefail

raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$raiz" || exit 1
corrida="sprint-2-$(date +%Y%m%d-%H%M%S)-$$"
salida=".local/verificaciones-sprint-2/$corrida"
mkdir -p "$salida" || exit 1
resumen="$salida/resumen.txt"
fallas=0
printf 'Venddy Store · Verificación del Sprint 2\nCommit: %s\n\n' "$(git rev-parse --short HEAD)" > "$resumen"

ejecutar() {
  local nombre="$1" titulo="$2" codigo
  shift 2
  printf '\n=== %s ===\n' "$titulo"
  "$@" 2>&1 | tee "$salida/$nombre.log"
  codigo=$?
  if [[ $codigo == 0 ]]; then
    printf 'PASÓ     %s\n' "$titulo" | tee -a "$resumen"
  else
    printf 'NO PASÓ  %s (código %s). Revisa %s/%s.log\n' "$titulo" "$codigo" "$salida" "$nombre" | tee -a "$resumen"
    fallas=1
  fi
  return "$codigo"
}

omitir() {
  printf 'PENDIENTE %s. %s\n' "$1" "$2" | tee -a "$resumen"
  fallas=1
}

calidad_estatica() {
  npm --prefix "$1" run typecheck && npm --prefix "$1" run lint
}

medir_cartas() {
  local navegador
  navegador="$(node -p "require('./frontend/node_modules/@playwright/test').chromium.executablePath()")" || return 1
  CHROME_PATH="$navegador" npm --prefix frontend run lighthouse
}

ejecutar openspec 'OpenSpec · especificaciones y criterios de aceptación' \
  openspec validate --all --strict --no-interactive
ejecutar calidad-web 'TypeScript y Biome · web' calidad_estatica frontend
ejecutar calidad-backend 'TypeScript y Biome · backend' calidad_estatica backend
ejecutar web 'Jest web · componentes y cobertura' \
  npm --prefix frontend run test:cobertura -- --runInBand

postgres_listo=0
if ejecutar postgres 'PostgreSQL local' docker compose up -d --wait db; then
  postgres_listo=1
  ejecutar backend 'Jest backend · unitarias, integración, arquitectura y cobertura' \
    npm --prefix backend run test:cobertura -- --maxWorkers=2
else
  omitir 'Jest backend' 'Enciende Docker para las pruebas de integración.'
fi

if ejecutar api-lista 'API local · puerto 4000' \
  curl -fsS --max-time 10 'http://localhost:4000/salud/listo'; then
  ejecutar newman 'Newman · recorridos de la API REST' \
    env API_URL=http://localhost:4000 npm --prefix backend run recorridos:api
  if ejecutar carta-lista 'Carta local · puerto 3000' \
    curl -fsS --max-time 15 -o /dev/null 'http://dulce-portal.localhost:3000/'; then
    ejecutar playwright 'Playwright · recorridos en Chromium' npm --prefix frontend run e2e -- --workers=1
    ejecutar lighthouse 'Lighthouse · rendimiento móvil y accesibilidad' medir_cartas
  else
    omitir 'Playwright y Lighthouse' 'Inicia la web compilada en el puerto 3000.'
  fi
else
  omitir 'Newman, Playwright y Lighthouse' 'Inicia la API local en el puerto 4000.'
fi

if [[ "$postgres_listo" == 1 ]] && command -v k6 >/dev/null 2>&1; then
  if ejecutar datos-carga 'Preparación de datos ficticios para k6' \
    env -u DATABASE_URL_ENSAYO_PROPIETARIO npm --prefix backend run ensayo:preparar; then
    export API_URL=http://localhost:4400 PUERTO_API_ENSAYO=4400 BASE_DEL_ENSAYO=venddy_ensayo
    export CPUS_DEL_ENSAYO=0.5 MEMORIA_DEL_ENSAYO=512M CARTA_TTL_MS=20000 CORTO=0 K6_NO_USAGE_REPORT=true
    ejecutar carga 'k6 · escalones hasta 2 000 usuarios e integridad de datos' \
      npm --prefix backend run ensayo -- "$corrida"
    ejecutar reportes 'k6 · latencia del reporte de ventas' \
      npm --prefix backend run ensayo:reportes -- "$corrida-reportes"
    printf '\nInformes de carga: backend/tests/carga/.ensayo/%s/ y %s-reportes/\n' \
      "$corrida" "$corrida" | tee -a "$resumen"
  else
    omitir 'k6' 'Revisa la preparación de la base ficticia.'
  fi
else
  omitir 'k6' 'Se necesitan k6 instalado y PostgreSQL local.'
fi

printf '\n=== Resultado final ===\n'
cat "$resumen"
printf '\nResumen guardado en %s\n' "$resumen"
exit "$fallas"
