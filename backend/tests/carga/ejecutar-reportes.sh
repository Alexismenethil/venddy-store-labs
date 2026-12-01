#!/usr/bin/env bash
set -euo pipefail

carga="$(cd "$(dirname "$0")" && pwd)"
raiz="$(cd "$carga/../../.." && pwd)"
corrida="${1:-reportes}"
if [[ ! "$corrida" =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*$ ]]; then
  echo 'Usa letras, números, guiones o guiones bajos en el nombre de la corrida.' >&2
  exit 2
fi
salida="$carga/.ensayo/$corrida"
api="${API_URL:-http://localhost:${PUERTO_API_ENSAYO:-4000}}"
export CPUS_DEL_ENSAYO="${CPUS_DEL_ENSAYO:-0.5}"
export MEMORIA_DEL_ENSAYO="${MEMORIA_DEL_ENSAYO:-512M}"
compose=(docker compose -f "$raiz/compose.yaml" -f "$carga/compose.ensayo.yaml")

test -f "$carga/.ensayo/accesos.json" || { echo "Primero ejecuta npm run ensayo:preparar."; exit 1; }
rm -rf "$salida" && mkdir -p "$salida"
cd "$raiz/backend"
{
  echo "fecha: $(date -u +%FT%TZ)"
  echo "commit: $(git -C "$raiz" rev-parse --short HEAD), con $(git -C "$raiz" status --porcelain | wc -l | tr -d ' ') archivos sin commit"
  echo "k6: $(k6 version | head -1)"
  echo "api: CPU $CPUS_DEL_ENSAYO, memoria $MEMORIA_DEL_ENSAYO"
} > "$salida/entorno.txt"

trap '"${compose[@]}" stop api-ensayo' EXIT
"${compose[@]}" up -d --build --wait api-ensayo
read -r subdominio token desde hasta < <(node -p "
  const { negocios: [negocio] } = require('$carga/.ensayo/accesos.json');
  const dia = (dias) => new Date(Date.now() - 18e6 + dias * 864e5).toISOString().slice(0, 10);
  [negocio.subdominio, negocio.personal.find((p) => p.rol === 'administrador').token, dia(-29), dia(0)].join(' ')")
for _ in 1 2 3; do
  curl -fsS -o /dev/null -H "Authorization: Bearer $token" \
    "$api/api/v1/negocios/$subdominio/reportes/ventas?desde=$desde&hasta=$hasta"
done

set +e
k6 run --env API_URL="$api" --env SALIDA="$salida/k6.json" "$carga/reportes.k6.js" 2>&1 | tee "$salida/k6.log"
estado_k6=${PIPESTATUS[0]}
set -e

echo "k6 terminó con el código $estado_k6. El 99 indica que algún límite no se cumplió."
exit "$estado_k6"
