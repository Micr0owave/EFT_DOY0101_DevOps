#!/usr/bin/env bash
# Despliegue sobre un clúster EKS ya creado con deploy/aws/eksctl-cluster.yaml.
# Asume contexto kubectl apuntando al clúster. No crea roles IAM ni el clúster.
#   scripts/deploy-eks.sh
#   scripts/deploy-eks.sh --no-addons --skip-istio
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ISTIOCTL="${ISTIOCTL:-istioctl}"
ADDONS=1
SKIP_ISTIO=0

usage() { sed -n '2,6p' "$0"; exit "${1:-0}"; }
while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-addons)  ADDONS=0; shift ;;
    --skip-istio) SKIP_ISTIO=1; shift ;;
    -h|--help)    usage 0 ;;
    *) echo "Argumento desconocido: $1" >&2; usage 2 ;;
  esac
done

have() { command -v "$1" >/dev/null 2>&1; }
have kubectl || { echo "kubectl no está en PATH" >&2; exit 1; }
kubectl cluster-info >/dev/null 2>&1 || { echo "kubectl no apunta a un clúster EKS" >&2; exit 1; }
echo "==> contexto: $(kubectl config current-context)"

if [[ "$SKIP_ISTIO" -eq 0 ]]; then
  if kubectl -n istio-system get deploy istio-ingressgateway >/dev/null 2>&1; then
    echo "==> istio: ya instalado"
  else
    have "$ISTIOCTL" || { echo "istioctl no está en PATH (exporta ISTIOCTL=/ruta/istioctl)" >&2; exit 1; }
    echo "==> istio: instalando perfil demo + access log JSON"
    "$ISTIOCTL" install --skip-confirmation \
      --set profile=demo \
      --set meshConfig.accessLogFile=/dev/stdout \
      --set meshConfig.accessLogEncoding=JSON \
      --set meshConfig.rewriteAppHTTPProbe=true
  fi
  if [[ "$ADDONS" -eq 1 ]]; then
    if [[ -z "${ISTIO_ADDONS:-}" ]]; then
      ISTIO_BIN="$(command -v "$ISTIOCTL")"
      ISTIO_ADDONS="$(cd "$(dirname "$ISTIO_BIN")/.." && pwd)/samples/addons"
    fi
    for addon in prometheus kiali grafana; do
      [[ -f "$ISTIO_ADDONS/$addon.yaml" ]] && kubectl apply -f "$ISTIO_ADDONS/$addon.yaml" >/dev/null
    done
  fi
fi

echo "==> namespace y secret"
kubectl create namespace eft-demo --dry-run=client -o yaml | kubectl apply -f - >/dev/null
kubectl -n eft-demo create secret generic eft-demo-secrets \
  --from-literal=SPRING_RABBITMQ_USERNAME="${RABBITMQ_USER:-eft}" \
  --from-literal=SPRING_RABBITMQ_PASSWORD="${RABBITMQ_PASSWORD:-eftpass}" \
  --from-literal=AZURE_TENANT_ID="${AZURE_TENANT_ID:?define AZURE_TENANT_ID}" \
  --from-literal=API_CLIENT_ID="${API_CLIENT_ID:?define API_CLIENT_ID}" \
  --dry-run=client -o yaml | kubectl apply -f - >/dev/null

echo "==> aplicando overlay eks + istio"
kubectl apply -k "$ROOT/deploy/k8s/overlays/eks"
kubectl apply -k "$ROOT/deploy/istio"

echo "==> esperando datos"
kubectl -n eft-demo rollout status deploy/rabbitmq --timeout=300s
kubectl -n eft-demo rollout status deploy/kafka --timeout=420s

echo "==> creando topics de Kafka"
for _ in $(seq 1 30); do
  kubectl -n eft-demo exec deploy/kafka -- /opt/kafka/bin/kafka-topics.sh \
    --bootstrap-server localhost:9092 --list >/dev/null 2>&1 && break
  sleep 5
done
for topic in orders.events orders.events.DLT audit.timeline audit.timeline.DLT; do
  kubectl -n eft-demo exec deploy/kafka -- /opt/kafka/bin/kafka-topics.sh \
    --bootstrap-server localhost:9092 --create --if-not-exists \
    --topic "$topic" --partitions 3 --replication-factor 1
done

echo "==> esperando aplicaciones"
for svc in eft-demo-service eft-demo-frontend; do
  kubectl -n eft-demo rollout status "deploy/$svc" --timeout=420s
done

echo "==> estado"
kubectl -n eft-demo get pods
kubectl -n istio-system get svc istio-ingressgateway

HOST=""
for _ in $(seq 1 60); do
  HOST="$(kubectl -n istio-system get svc istio-ingressgateway \
    -o jsonpath='{.status.loadBalancer.ingress[0].hostname}' 2>/dev/null || true)"
  [[ -n "$HOST" ]] && break
  sleep 5
done
if [[ -n "$HOST" ]]; then
  echo "Gateway: http://$HOST  (actualiza CORS_ORIGINS en deploy/k8s/base/config.yaml)"
else
  echo "AVISO: el LoadBalancer del ingress gateway sigue Pending. Revisa:"
  echo "  kubectl -n istio-system describe svc istio-ingressgateway"
fi

