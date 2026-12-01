#!/usr/bin/env bash
set -euo pipefail

corrida="${1:?Indica el nombre de la corrida, por ejemplo base.}"
if [[ ! "$corrida" =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*$ ]]; then
  echo 'Usa letras, números, guiones o guiones bajos en el nombre de la corrida.' >&2
  exit 2
fi
carga="$(cd "$(dirname "$0")" && pwd)"
raiz="$(cd "$carga/../../.." && pwd)"
salida="$carga/.ensayo/$corrida"
api="${API_URL:-http://localhost:4000}"
export CPUS_DEL_ENSAYO="${CPUS_DEL_ENSAYO:-0.5}"
export MEMORIA_DEL_ENSAYO="${MEMORIA_DEL_ENSAYO:-512M}"
export CARTA_TTL_MS="${CARTA_TTL_MS:-20000}"
compose=(docker compose -f "$raiz/compose.yaml" -f "$carga/compose.ensayo.yaml")

test -f "$carga/.ensayo/accesos.json" || { echo "Primero ejecuta npm run ensayo:preparar."; exit 1; }
rm -rf "$salida" && mkdir -p "$salida"
cd "$raiz/backend"
{
  echo "fecha: $(date -u +%FT%TZ)"
  echo "commit: $(git -C "$raiz" rev-parse --short HEAD), con $(git -C "$raiz" status --porcelain | wc -l | tr -d ' ') archivos sin commit"
  echo "k6: $(k6 version | head -1)"
  echo "docker: $(docker version --format '{{.Server.Version}}')"
  echo "api: CPU $CPUS_DEL_ENSAYO, memoria $MEMORIA_DEL_ENSAYO, CARTA_TTL_MS $CARTA_TTL_MS"
  echo "corto: ${CORTO:-0}"
} > "$salida/entorno.txt"

"${compose[@]}" up -d --build --wait api
for subdominio in $(node -p "require('$carga/.ensayo/accesos.json').negocios.map((n) => n.subdominio).join(' ')"); do
  curl -fsS -o /dev/null "$api/api/v1/negocios/$subdominio/carta"
done

npx tsx "$carga/medir-contenedor.ts" "$("${compose[@]}" ps -q api)" "$salida/contenedor.csv" &
medidor_contenedor=$!
API_URL="$api" npx tsx "$carga/medir-llegada-a-cocina.ts" "$salida/cocina.jsonl" > "$salida/cocina.log" 2>&1 &
medidor_cocina=$!
trap 'kill "$medidor_contenedor" "$medidor_cocina" 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do grep -q 'conectado' "$salida/cocina.log" && break; sleep 1; done
grep -q 'conectado' "$salida/cocina.log" || { cat "$salida/cocina.log"; exit 1; }

set +e
k6 run --env API_URL="$api" --env SALIDA="$salida/k6.json" --env CORTO="${CORTO:-0}" \
  "$carga/escalones.k6.js" 2>&1 | tee "$salida/k6.log"
estado_k6=${PIPESTATUS[0]}
set -e

kill -TERM "$medidor_contenedor" "$medidor_cocina"
wait "$medidor_contenedor" "$medidor_cocina" 2>/dev/null || true
trap - EXIT

"${compose[@]}" exec -T db psql -U venddy_propietario -d "${BASE_DEL_ENSAYO:-venddy_ensayo}" \
  -f - < "$carga/integridad.sql" | tee "$salida/integridad.txt"
npx tsx "$carga/resumir-ensayo.ts" "$salida"
"${compose[@]}" stop api
echo "k6 terminó con el código $estado_k6. El 99 indica que algún límite no se cumplió."
exit "$estado_k6"
