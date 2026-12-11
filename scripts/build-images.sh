#!/usr/bin/env bash
set -euo pipefail
# Build local images for kind demo
SERVICES=(eft-demo-service eft-demo-frontend)
for s in "${SERVICES[@]}"; do
  echo "== build $s =="
  docker build -t "eft/${s}:local" -f "${s}/Dockerfile" "${s}"
done
if [[ "${1:-}" == "--load-kind" ]]; then
  CLUSTER="${2:-eft-demo}"
  for s in "${SERVICES[@]}"; do
    kind load docker-image "eft/${s}:local" --name "$CLUSTER"
  done
fi
