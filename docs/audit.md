# Auditoria de seguridad y cumplimiento (EFT DOY0101)

## Objetivo

Ejecutar controles de auditoria reproducibles sobre el repositorio (secretos, vulnerabilidades, configuracion IaC/contenedores, manifiestos K8s) y dejar evidencia trazable.

## Controles

| Control | Herramienta | Comando | Evidencia |
|---|---|---|---|
| Secretos | Gitleaks | `gitleaks detect --source . --config .gitleaks.toml --no-git --redact` | `docs/evidence/audit-report.txt` |
| Vulnerabilidades / misconfig | Trivy fs | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL --ignore-unfixed --exit-code 1 .` | `docs/evidence/audit-report.txt` |
| Config Docker/K8s | Trivy config | `trivy config --severity HIGH,CRITICAL --exit-code 0 .` | `docs/evidence/audit-report.txt` |
| Manifiestos K8s | kubeconform | `kubeconform -strict -ignore-missing-schemas -summary <manifests>` | `docs/evidence/audit-report.txt` |
| Dependencias frontend | npm audit | `cd eft-demo-frontend && npm audit --omit=dev --audit-level=critical` | `docs/evidence/audit-report.txt` (si `node_modules` existe) |

## Ejecucion

```bash
# Linux/macOS/Git Bash/WSL
bash scripts/audit.sh
```

El script usa herramientas locales si existen; si no, intenta contenedores Docker (`zricethezav/gitleaks`, `aquasec/trivy`, `ghcr.io/yannh/kubeconform`). Si un control obligatorio no puede ejecutarse (herramienta ausente), el reporte lo marca como `MISSING` y termina con `FAIL` (no inventa resultados).

## Criterio de aprobado

- Gitleaks: 0 leaks.
- Trivy fs: 0 findings CRITICAL.
- kubeconform: manifests validos (cuando `deploy/k8s` existe).
- npm audit: 0 critical (cuando aplica).

## Evidencia

- Salida real: `docs/evidence/audit-report.txt` (generada por `scripts/audit.sh`).
- CI: artifacts `surefire-jacoco-reports` y `kind-cluster-logs` en GitHub Actions; logs del job `security`.

## Observaciones

- Los valores `eft/eftpass` y tenant/client IDs de Azure son placeholders publicos del proyecto; estan allowlisteados en `.gitleaks.toml`.
- No se incluyen secretos reales en el repositorio. Secretos de despliegue se gestionan via GitHub Secrets/Variables.

