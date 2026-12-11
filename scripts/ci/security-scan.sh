#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

# Trivy (filesystem)
if command -v trivy >/dev/null 2>&1; then
  trivy fs --scanners vuln,secret,misconfig --severity CRITICAL --ignore-unfixed --exit-code 1 --skip-dirs node_modules --skip-dirs dist --skip-dirs target .
else
  echo "trivy not installed; using docker image"
  docker run --rm -v "$PWD:/repo" -w /repo aquasec/trivy:0.57.1 fs --scanners vuln,secret,misconfig --severity CRITICAL --ignore-unfixed --exit-code 1 --skip-dirs node_modules --skip-dirs dist --skip-dirs target .
fi

# Trivy config (Dockerfiles/K8s) - non-blocking
if command -v trivy >/dev/null 2>&1; then
  trivy config --severity HIGH,CRITICAL --exit-code 0 --skip-dirs node_modules --skip-dirs dist --skip-dirs target .
else
  docker run --rm -v "$PWD:/repo" -w /repo aquasec/trivy:0.57.1 config --severity HIGH,CRITICAL --exit-code 0 --skip-dirs node_modules --skip-dirs dist --skip-dirs target .
fi

# Gitleaks
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks detect --source . --config .gitleaks.toml --no-git --redact --exit-code 1
else
  echo "gitleaks not installed; using docker image"
  docker run --rm -v "$PWD:/repo" -w /repo zricethezav/gitleaks:v8.21.2 detect --source=/repo --config=/repo/.gitleaks.toml --no-git --redact --exit-code 1
fi

# K8s manifest validation
if [ -d deploy/k8s ]; then
  if command -v kubeconform >/dev/null 2>&1; then
    find deploy/k8s -type f \( -name '*.yaml' -o -name '*.yml' \) ! -name 'secret.yaml' ! -name '*.secret.yaml' -print0 \
      | xargs -0 -r kubeconform -strict -ignore-missing-schemas -summary
  else
    echo "kubeconform not installed; using docker image"
    docker run --rm -v "$PWD:/repo" -w /repo ghcr.io/yannh/kubeconform:v0.6.7 \
      -strict -ignore-missing-schemas -summary $(find deploy/k8s -type f \( -name '*.yaml' -o -name '*.yml' \) ! -name 'secret.yaml' ! -name '*.secret.yaml' -printf '/repo/%P ')
  fi
else
  echo "No deploy/k8s found; skipping kubeconform."
fi
