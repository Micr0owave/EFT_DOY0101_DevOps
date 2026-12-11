# Seguridad - EFT Demo (EFT DOY0101)

## Controles implementados

| Control | Herramienta | Donde | Gate |
|---|---|---|---|
| Escaneo de secretos | Gitleaks (`.gitleaks.toml`) | `ci.yml` job `security`, `security-audit.yml`, `scripts/audit.sh` | Bloquea (exit 1) ante secretos reales. |
| SCA / vulnerabilidades FS | Trivy fs (`--severity CRITICAL --ignore-unfixed`) | `ci.yml`, `security-audit.yml`, `scripts/audit.sh` | Bloquea ante CRITICAL. |
| IaC / Dockerfile / K8s config | Trivy config | `ci.yml`, `scripts/audit.sh` | No bloquea (visibilidad HIGH/CRITICAL). |
| Validacion manifests K8s | kubeconform (`-strict -ignore-missing-schemas`) | `ci.yml`, `scripts/audit.sh` | Bloquea si manifests invalidos (cuando existe `deploy/k8s`). |
| SAST | SonarQube (`mvn sonar:sonar`) | `ci.yml` (opcional por token) | Se ejecuta solo con `SONAR_TOKEN`; falla si el scan falla. |
| SCA adicional | Snyk (contenedor CLI) | `security-audit.yml` (opcional por token) | Bloquea CRITICAL cuando hay token. |
| Dependencias | Dependabot | `.github/dependabot.yml` | PRs semanales (actions, maven, npm, docker). |
| Revision de dependencias en PR | dependency-review-action | `security-audit.yml` | Bloquea severidad critical en PR. |

## Politicas de GitHub (gobernanza)

| Politica | Configuracion | Como se aplica |
|---|---|---|
| Proteccion de ramas `main` y `develop` | Ruleset: PR obligatorio, 1 aprobacion, code owner review, dismissal stale reviews, required status checks (`build-test`, `security`, `docker-build`), historial lineal, sin force-push, sin borrado. | `scripts/ci/apply-branch-protection.sh` (gh API). Requiere admin. |
| CODEOWNERS | `.github/CODEOWNERS` define responsables por area (`.github/`, `deploy/`, `scripts/`, servicios). | Efectivo con branch protection + "require code owner review". |
| Environment `production` | Requiere reviewers antes de `deploy-kind`/`deploy-eks`. | Configurar en GitHub Settings > Environments > production. El workflow declara `environment: production`. |
| Minimo privilegio | `permissions` explicitos en workflows (`contents: read`, `packages: write` solo en CD publish). | En YAML de workflows. |
| Secretos | Solo GitHub Secrets/Variables; nunca en repo. | `.gitignore` + gitleaks. |

## Gitleaks: allowlist de placeholders publicos

El repo contiene valores publicos de ejemplo (no secretos reales): `eftpass`/`eft` (RabbitMQ local), tenant/client IDs de Azure usados en docs, placeholders `TU_*`. `.gitleaks.toml` los allowlistea por regex/ruta para evitar falsos positivos, manteniendo reglas por defecto para secretos reales.

## Mapeo a requisitos EFT

| IE | Cobertura |
|---|---|
| IE4 (contenedores) | Dockerfiles multi-stage, usuario no root, labels OCI, healthcheck, `.dockerignore`. |
| IE7 (CI/CD) | `ci.yml` + `cd.yml`: build, test, scan, build imagen, publish, deploy, smoke test. |
| IE8 (seguridad) | Gitleaks, Trivy, Sonar (opcional), Snyk (opcional), Dependabot, dependency-review. |
| IE9 (gobernanza) | Ruleset PR+checks, CODEOWNERS, environment `production` con reviewers, template PR. |
| IE13 (auditoria/evidencia) | `scripts/audit.sh` genera `docs/evidence/audit-report.txt`; artifacts de Actions; trazabilidad SHA. |

## Manejo de hallazgos

- CRITICAL (Trivy/Gitleaks): bloquea pipeline.
- HIGH (Trivy config): visible, no bloquea por defecto (se puede elevar a gate cuando los manifests base esten estabilizados).
- Dependabot: PRs con labels; revisar y mergear tras CI verde.
- Falsos positivos: documentar en `.gitleaks.toml` (solo valores publicos confirmados) o `.trivyignore` con justificacion (no creado por defecto).

