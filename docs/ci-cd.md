# CI/CD - EFT Demo (EFT DOY0101)

Documentacion operativa del pipeline. No incluye capturas; la evidencia se obtiene de los logs/artefactos de GitHub Actions y de `docs/evidence/audit-report.txt`.

## 1. Pipeline (etapas y gates)

| Etapa | Workflow / Job | Que hace | Gate |
|---|---|---|---|
| Build + unit tests | `ci.yml` / `build-test` | `mvn -B -ntp -f pom.xml org.jacoco:jacoco-maven-plugin:0.8.12:prepare-agent test ...:report` (Java 21, cache Maven). Publica surefire + JaCoCo como artifact. | Falla si cualquier test falla. |
| SAST (opcional) | `ci.yml` / `build-test` | `mvn sonar:sonar` solo si `SONAR_TOKEN` existe. | No bloquea por ausencia de token; si hay token y Sonar falla, falla el paso. |
| Secret scan | `ci.yml` / `security` | Gitleaks (`.gitleaks.toml`) en contenedor Docker. | Falla ante secretos reales (exit 1). |
| SCA / vuln FS | `ci.yml` / `security` | Trivy filesystem `--severity CRITICAL --ignore-unfixed --exit-code 1`. | Falla ante CRITICAL. |
| IaC / config scan | `ci.yml` / `security` | Trivy config (Dockerfiles/K8s) y `kubeconform` (si existe `deploy/k8s`). | Trivy config no bloquea (visibilidad); kubeconform bloquea si manifests invalidos. |
| Build de imagen | `ci.yml` / `docker-build` | Matriz 9 servicios, Buildx + cache GHA. Sin push en PR. | Falla si no construye. |
| Publish | `cd.yml` / `publish` | Push a GHCR `ghcr.io/micr0owate/eft-demo-service|eft-demo-frontend:latest` y `:sha-<commit>`. Docker Hub opcional. | Solo en `main` (o dispatch). |
| Deploy continuo | `cd.yml` / `deploy-kind` | kind + Istio demo (prometheus/kiali/grafana) + apply K8s/istio + rollout + smoke test. | Requiere environment `production` (reviewer). Falla si smoke test falla. |
| Deploy EKS (opcional) | `cd.yml` / `deploy-eks` | `aws eks update-kubeconfig` + apply overlay eks. | Solo si `vars.ENABLE_EKS_DEPLOY=='true'` y secrets AWS presentes. |

## 2. Triggers

| Evento | CI | CD | Security audit |
|---|---:|---:|---:|
| `push` a `develop`, `feature/**`, `hotfix/**` | Si | No | No |
| `pull_request` a `main` o `develop` | Si | No | Si (dependency review + scan) |
| `push` a `main` | Si (por PR previo) | Si | No |
| `schedule` lunes 09:30 UTC | No | No | Si |
| `workflow_dispatch` | No | Si | Si |

## 3. Estrategia de ramas y PR

- Ramas: `main` (estable/despliegue), `develop` (integracion), `feature/*`, `hotfix/*`.
- PR obligatorio hacia `main`/`develop` (sin push directo).
- Revisores: al menos 1 aprobacion + code owner (`.github/CODEOWNERS`).
- Checks requeridos (ruleset): `build-test`, `security`, `docker-build`.
- Historial lineal, no force-push, no borrado de ramas protegidas.
- Aplicacion automatizable: `scripts/ci/apply-branch-protection.sh` (requiere `gh` admin; no se ejecuta en CI).

## 4. Secrets / variables

| Nombre | Tipo | Uso |
|---|---|---|
| `GITHUB_TOKEN` | automatico | Push a GHCR, API GitHub. |
| `SONAR_TOKEN` | secret (opcional) | SonarQube/SonarCloud. |
| `SONAR_HOST_URL` | secret/var (opcional) | URL Sonar self-hosted. |
| `SNYK_TOKEN` | secret (opcional) | Scan Snyk. |
| `DOCKERHUB_USERNAME` / `DOCKERHUB_TOKEN` | secret (opcional) | Publicacion espejo Docker Hub. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_REGION` / `EKS_CLUSTER_NAME` | secret (opcional) | Deploy EKS. |
| `ENABLE_EKS_DEPLOY` | variable repo | Habilita job EKS (`true`). |

No se versionan secretos reales. `.gitignore` bloquea `.env`, `*.pem/jks/p12`, `deploy/**/secret.yaml`.

## 5. Trazabilidad y rollback

- Trazabilidad: cada imagen se etiqueta con `sha-<GITHUB_SHA>` y `latest`; el deploy pinea la imagen por SHA (`kubectl set image ...:sha-${GITHUB_SHA}`) y registra el rollout.
- Artefactos: surefire/jacoco, logs de cluster (`kubectl get all`, `istioctl analyze`, describe/logs) quedan como artifacts.
- Rollback:
  - Aplicativo: `kubectl -n eft-demo rollout undo deployment/<svc>` o redeploy del SHA anterior.
  - Imagen: re-ejecutar CD con el commit bueno (`workflow_dispatch` sobre `main` en ese SHA) o `kubectl set image` al tag `sha-<commit-anterior>`.
  - Infra: revertir PR (git revert) y dejar que CD redepliegue.

## 6. Comandos reproducibles

```bash
# tests (local, igual que CI)
mvn -B -ntp -f pom.xml org.jacoco:jacoco-maven-plugin:0.8.12:prepare-agent test org.jacoco:jacoco-maven-plugin:0.8.12:report

# auditoria local
bash scripts/audit.sh

# build imagen
docker build -t eft-demo-service:local -f eft-demo-service/Dockerfile eft-demo-service

# smoke test (con kubectl apuntando al cluster)
NAMESPACE=eft-demo bash scripts/smoke-test.sh
```


