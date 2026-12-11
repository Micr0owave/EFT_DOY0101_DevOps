#!/usr/bin/env bash
set -euo pipefail
NAMESPACE="${NAMESPACE:-eft-demo}"
echo "== smoke test =="
kubectl -n "$NAMESPACE" get pods
kubectl -n "$NAMESPACE" port-forward svc/eft-demo-service 18080:8080 >/tmp/pf-svc.log 2>&1 &
PF1=$!
kubectl -n "$NAMESPACE" port-forward svc/eft-demo-frontend 18081:80 >/tmp/pf-fe.log 2>&1 &
PF2=$!
cleanup() { kill $PF1 $PF2 2>/dev/null || true; }
trap cleanup EXIT
sleep 5
echo "-- /api/ping --"
curl -fsS http://127.0.0.1:18080/api/ping
echo
echo "-- /api/info --"
curl -fsS http://127.0.0.1:18080/api/info
echo
echo "-- frontend / --"
curl -fsSI http://127.0.0.1:18081/ | head -n 5
echo "SMOKE OK"
