#!/usr/bin/env bash
# Auditoria local reproducible (no inventa resultados: todo se captura en docs/evidence/audit-report.txt)
set -u -o pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

REPORT="docs/evidence/audit-report.txt"
mkdir -p docs/evidence
: > "$REPORT"

log() { printf '%s\n' "$*" | tee -a "$REPORT"; }
run() {
  log ""
  log "$ $*"
  "$@" 2>&1 | tee -a "$REPORT"
  return ${PIPESTATUS[0]}
}

log "EFT Demo audit report"
log "Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null || date)"
log "Host: $(uname -a 2>/dev/null || hostname)"
log "Commit: $(git rev-parse --short HEAD 2>/dev/null || echo 'N/A (git metadata not available)')"

overall=0

# --- Gitleaks (mandatory) ---
log ""
log "## Gitleaks (secrets scan)"
if command -v gitleaks >/dev/null 2>&1; then
  run gitleaks detect --source . --config .gitleaks.toml --no-git --redact --exit-code 1 || overall=1
elif command -v docker >/dev/null 2>&1; then
  run docker run --rm -v "$PWD:/repo" -w /repo zricethezav/gitleaks:v8.21.2 detect --source=/repo --config=/repo/.gitleaks.toml --no-git --redact --exit-code 1 || overall=1
else
  log "MISSING: gitleaks/docker not available (mandatory control)."
  overall=1
fi

# --- Trivy FS (mandatory gate: CRITICAL) ---
log ""
log "## Trivy filesystem (CRITICAL gate)"
if command -v trivy >/dev/null 2>&1; then
  run trivy fs --scanners vuln,secret,misconfig --severity CRITICAL --ignore-unfixed --exit-code 1 --skip-dirs node_modules --skip-dirs dist --skip-dirs target . || overall=1
elif command -v docker >/dev/null 2>&1; then
  run docker run --rm -v "$PWD:/repo" -w /repo aquasec/trivy:0.57.1 fs --scanners vuln,secret,misconfig --severity CRITICAL --ignore-unfixed --exit-code 1 --skip-dirs node_modules --skip-dirs dist --skip-dirs target . || overall=1
else
  log "MISSING: trivy/docker not available (mandatory control)."
  overall=1
fi

# --- Trivy config (visibility, non-blocking) ---
log ""
log "## Trivy config (Dockerfiles/K8s, non-blocking)"
if command -v trivy >/dev/null 2>&1; then
  run trivy config --severity HIGH,CRITICAL --exit-code 0 --skip-dirs node_modules --skip-dirs dist --skip-dirs target . || true
elif command -v docker >/dev/null 2>&1; then
  run docker run --rm -v "$PWD:/repo" -w /repo aquasec/trivy:0.57.1 config --severity HIGH,CRITICAL --exit-code 0 --skip-dirs node_modules --skip-dirs dist --skip-dirs target . || true
else
  log "SKIP: trivy/docker not available."
fi

# --- kubeconform (mandatory when manifests exist) ---
log ""
log "## kubeconform (K8s manifests)"
if [ -d deploy/k8s ]; then
  mapfile -t manifests < <(find deploy/k8s -type f \( -name '*.yaml' -o -name '*.yml' \) ! -name 'secret.yaml' ! -name '*.secret.yaml')
  if [ ${#manifests[@]} -eq 0 ]; then
    log "No manifest YAML files found under deploy/k8s; skipping."
  elif command -v kubeconform >/dev/null 2>&1; then
    run kubeconform -strict -ignore-missing-schemas -summary "${manifests[@]}" || overall=1
  elif command -v docker >/dev/null 2>&1; then
    # mount repo and pass repo-relative paths
    rel=()
    for m in "${manifests[@]}"; do rel+=("/repo/${m#./}"); done
    run docker run --rm -v "$PWD:/repo" -w /repo ghcr.io/yannh/kubeconform:v0.6.7 -strict -ignore-missing-schemas -summary "${rel[@]}" || overall=1
  else
    log "MISSING: kubeconform/docker not available but deploy/k8s exists (mandatory)."
    overall=1
  fi
else
  log "No deploy/k8s directory; skipping (will become mandatory once manifests exist)."
fi

# --- npm audit (frontend, only when node_modules exists) ---
log ""
log "## npm audit (frontend)"
if [ -d eft-demo-frontend/node_modules ]; then
  if command -v npm >/dev/null 2>&1; then
    run bash -c "cd eft-demo-frontend && npm audit --omit=dev --audit-level=critical" || overall=1
  else
    log "SKIP: npm not available."
  fi
else
  log "SKIP: eft-demo-frontend/node_modules not present (run npm ci to enable)."
fi

log ""
if [ $overall -eq 0 ]; then
  log "RESULT: PASS"
else
  log "RESULT: FAIL (see findings above)"
fi

exit $overall

