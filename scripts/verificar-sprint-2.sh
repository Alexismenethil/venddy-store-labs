#!/usr/bin/env bash
set -uo pipefail

uso() {
  printf 'Uso: bash scripts/verificar-sprint-2.sh [--sin-carga] [--produccion]\n'
  printf '  --sin-carga   omite k6, que toma unos 20 minutos.\n'
  printf '  --produccion  comprueba también la portada, una carta y la API publicadas, solo con GET.\n'
}

carga=1
produccion=0
for opcion in "$@"; do
  case "$opcion" in
    --sin-carga) carga=0 ;;
    --produccion) produccion=1 ;;
    -h | --help) uso; exit 0 ;;
    *) printf 'Opción desconocida: %s\n' "$opcion" >&2; uso >&2; exit 2 ;;
  esac
done

raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$raiz" || exit 1
corrida="sprint-2-$(date +%Y%m%d-%H%M%S)-$$"
salida=".local/verificaciones-sprint-2/$corrida"
mkdir -p "$salida" || exit 1
resumen="$salida/resumen.txt"
fallas=0
inicio_total=$SECONDS
printf 'Venddy Store · Verificación del Sprint 2\nCommit: %s, con %s archivos sin commit\nFecha: %s\nNode.js %s · %s\n\n' \
  "$(git rev-parse --short HEAD)" "$(git status --porcelain | wc -l | tr -d ' ')" "$(date '+%d/%m/%Y %H:%M')" \
  "$(node --version)" "$(docker --version 2>/dev/null || printf 'sin Docker')" > "$resumen"

duracion() {
  if (($1 >= 60)); then printf '%d min %02d s' $(($1 / 60)) $(($1 % 60)); else printf '%d s' "$1"; fi
}

ejecutar() {
  local nombre="$1" titulo="$2" codigo inicio=$SECONDS
  shift 2
  printf '\n=== %s ===\n' "$titulo"
  "$@" 2>&1 | tee "$salida/$nombre.log"
  codigo=$?
  if [[ $codigo == 0 ]]; then
    printf 'PASÓ     %s · %s\n' "$titulo" "$(duracion $((SECONDS - inicio)))" | tee -a "$resumen"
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

responde() {
  curl -fsS --max-time "${2:-30}" -o /dev/null -w "HTTP %{http_code} en %{time_total} s\n" "$1"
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

if [[ "$produccion" == 1 ]]; then
  url_publica="${URL_PUBLICA:-https://venddy.store}"
  carta_publica="${CARTA_PUBLICA:-https://dulce-portal.venddy.store}"
  api_publica="${API_PUBLICA:-https://venddy-store-labs-api.onrender.com}"
  ejecutar prod-api 'Producción · salud de la API' curl -fsS --max-time 90 "$api_publica/salud/en-vivo"
  ejecutar prod-contrato 'Producción · contrato OpenAPI en /api-docs' responde "$api_publica/api-docs/"
  ejecutar prod-portada 'Producción · portada' responde "$url_publica/"
  ejecutar prod-carta 'Producción · carta de un negocio' responde "$carta_publica/"
fi

if [[ "$carga" == 0 ]]; then
  printf 'OMITIDA  k6, con --sin-carga.\n' | tee -a "$resumen"
elif [[ "$postgres_listo" == 1 ]] && command -v k6 >/dev/null 2>&1; then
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

printf '\nDuración total: %s\n' "$(duracion $((SECONDS - inicio_total)))" | tee -a "$resumen"
printf '\n=== Resultado final ===\n'
cat "$resumen"
printf '\nResumen guardado en %s\n' "$resumen"
exit "$fallas"
