#!/usr/bin/env bash
set -euo pipefail
# Limpieza de recursos demo (no toca otros clusters/proyectos)
kind delete cluster --name "${KIND_CLUSTER_NAME:-eft-demo}" || true
echo "Para EKS (si aplica): eksctl delete cluster -f deploy/aws/eksctl-cluster.yaml"
