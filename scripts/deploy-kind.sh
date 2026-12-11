#!/usr/bin/env bash
set -euo pipefail
# Demo local: kind + istio + manifests
CLUSTER="${KIND_CLUSTER_NAME:-eft-demo}"
NAMESPACE="${NAMESPACE:-eft-demo}"
kind create cluster --name "$CLUSTER" 2>/dev/null || echo "cluster exists"
istioctl install --set profile=demo -y
kubectl apply -f https://raw.githubusercontent.com/istio/istio/release-1.23/samples/addons/prometheus.yaml || true
kubectl apply -f https://raw.githubusercontent.com/istio/istio/release-1.23/samples/addons/grafana.yaml || true
kubectl apply -f https://raw.githubusercontent.com/istio/istio/release-1.23/samples/addons/kiali.yaml || true
bash scripts/build-images.sh --load-kind "$CLUSTER"
kubectl apply -k deploy/k8s/overlays/kind
kubectl apply -k deploy/istio/
kubectl -n "$NAMESPACE" rollout status deploy/eft-demo-service --timeout=300s
kubectl -n "$NAMESPACE" rollout status deploy/eft-demo-frontend --timeout=300s
NAMESPACE="$NAMESPACE" bash scripts/smoke-test.sh
