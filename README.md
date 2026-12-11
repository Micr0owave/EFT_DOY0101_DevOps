# EFT DOY0101 - Ingenieria DevOps

[![CI](https://github.com/Micr0owave/EFT_DOY0101_DevOps/actions/workflows/ci.yml/badge.svg)](https://github.com/Micr0owave/EFT_DOY0101_DevOps/actions/workflows/ci.yml)
[![CD](https://github.com/Micr0owave/EFT_DOY0101_DevOps/actions/workflows/cd.yml/badge.svg)](https://github.com/Micr0owave/EFT_DOY0101_DevOps/actions/workflows/cd.yml)

Repositorio para la Evaluacion Final Transversal de DOY0101 (Ingenieria DevOps).

Incluye una app demo chica (un microservicio Spring Boot + un frontend nginx) solo para poder ejecutar el pipeline y mostrar el despliegue. Sobre eso armé lo pedido en la pauta: Git Flow, CI/CD, contenedores, analisis de seguridad, Kubernetes + Istio y observabilidad (Prometheus/Grafana/Kiali y manifiestos CloudWatch).

> Nota: `eft-demo-service` y `eft-demo-frontend` son solo la app de prueba para la entrega DevOps. No corresponden a proyectos de otras asignaturas.

## Arquitectura

```mermaid
flowchart LR
  U[Usuario] --> IG[Istio Ingress Gateway]
  IG --> FE[eft-demo-frontend (nginx)]
  IG -->|/api| SVC[eft-demo-service (Spring Boot)]
  SVC --> ACT[Actuator health/info]
  subgraph Observabilidad
    P[Prometheus] --> G[Grafana]
    K[Kiali]
    CW[CloudWatch Container Insights]
  end
  IG -. metricas/logs .-> P
  IG -. metricas/logs .-> CW
```

## Stack

| Capa | Tecnologia |
|---|---|
| App demo | Java 21, Spring Boot 3.3.4, Nginx |
| Contenedores | Docker multi-stage, usuario no root, healthcheck |
| CI/CD | GitHub Actions (build, tests, JaCoCo, Trivy, Gitleaks, Sonar opcional, build/push GHCR) |
| Orquestacion | Kubernetes (Kustomize base/overlays kind/eks) |
| Service mesh | Istio (Gateway, VirtualService, DestinationRule, mTLS STRICT, retries/timeout) |
| Observabilidad | Prometheus, Grafana, Kiali, CloudWatch (dashboards/alarms) |

## Estructura

```text
.github/workflows/      CI/CD (ci.yml, cd.yml, security-audit.yml)
deploy/k8s/             Manifiestos Kubernetes (base + overlays kind/eks)
deploy/istio/           Gateway, VirtualService, DestinationRule, seguridad, telemetria
deploy/observability/   Dashboards Grafana/Kiali/Prometheus
deploy/aws/             CloudWatch + eksctl cluster
docs/                   Documentacion tecnica y presentacion
scripts/                Build, deploy, smoke test, auditoria
eft-demo-service/       Microservicio demo (Spring Boot)
eft-demo-frontend/      Frontend demo (nginx estatico)
```

## Como probar local

```bash
# Tests del servicio
cd eft-demo-service
mvn -B -ntp test

# Build imagenes
cd ..
docker build -t eft/eft-demo-service:local -f eft-demo-service/Dockerfile eft-demo-service
docker build -t eft/eft-demo-frontend:local -f eft-demo-frontend/Dockerfile eft-demo-frontend
```

## Despliegue en kind (demo)

```bash
bash scripts/deploy-kind.sh
# o manual:
kind create cluster --name eft-demo
istioctl install --set profile=demo -y
kubectl apply -k deploy/k8s/overlays/kind
kubectl apply -k deploy/istio/
bash scripts/smoke-test.sh
```

## CI/CD (resumen)

- **CI** (`push` a develop/feature/hotfix, `pull_request` a main/develop): compila y corre tests JUnit + JaCoCo, revisa secretos (Gitleaks) y vulnerabilidades (Trivy fs/config), valida manifiestos Kubernetes (kubeconform) y construye las imagenes Docker.
- **CD** (`push` a main, manual): publica imagenes en GHCR con tag `sha` y `latest`, despliega en kind con Istio (entorno `production` con aprobacion), ejecuta smoke test y sube logs.
- SonarQube queda opcional: corre solo si existe `SONAR_TOKEN`.

## Mapeo pauta (resumen)

| IE | Donde se ve |
|---|---|
| IE1-IE3 | `docs/branching.md`, ramas main/develop/feature/hotfix/release, PRs y tag |
| IE4 | `.github/workflows/ci.yml`, `cd.yml` |
| IE5 | `CONTRIBUTING.md`, `docs/branching.md`, `docs/uso-ia.md` |
| IE6 | `eft-demo-service/Dockerfile`, `eft-demo-frontend/Dockerfile`, `docs/containers.md` |
| IE7 | `eft-demo-service/src/test`, CI job `build-test` |
| IE8 | Trivy/Gitleaks/Sonar, probes, resources, securityContext, NetworkPolicy |
| IE9 | CD con gates (needs build+security), push a main |
| IE10 | `deploy/k8s/`, HPA/PDB, overlays |
| IE11 | `deploy/observability/`, CloudWatch, Prometheus/Grafana/Kiali |
| IE12 | `deploy/observability/grafana/`, `deploy/aws/cloudwatch/` |
| IE13 | `.github/CODEOWNERS`, PR template, rulesets/branch protection, `scripts/audit.sh` |

Detalle completo: `docs/pauta.md`.

## Documentacion

- `docs/branching.md` - estrategia de ramas y trazabilidad
- `docs/ci-cd.md` - pipelines y gates
- `docs/containers.md` - Dockerfiles y buenas practicas
- `docs/security.md` - SAST/SCA/secrets/gates
- `docs/kubernetes.md` - manifiestos y despliegue
- `docs/istio.md` - malla, trafico y seguridad
- `docs/observability.md` - metricas, logs, alertas
- `docs/presentation/guion.md` - guion de presentacion
- `docs/presentation/preguntas.md` - preguntas y respuestas

## Nota sobre evidencias

El Learner Lab de AWS no siempre está disponible. Dejé los manifiestos de CloudWatch/EKS listos en el repo; cuando no hubo sesión AWS activa no inventé capturas y lo marqué como pendiente de ejecución. Como antecedente real de observabilidad en EKS/CloudWatch (misma asignatura) está la EP3: https://github.com/Micr0owave/EP3_DOY0101_Observabilidad.
