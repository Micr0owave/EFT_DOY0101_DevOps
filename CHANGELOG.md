# Changelog

Formato basado en Keep a Changelog. Versionado semántico.

## [1.0.0] — 2026-12-11

Versión del EFT DevOps DOY0101: ciclo de vida completo sobre EFT Demo.

### Added

- Workflow de integración continua `.github/workflows/ci.yml` con build, tests, JaCoCo, Sonar opcional, Gitleaks, Trivy, kubeconform y build matricial de 9 imágenes.
- Workflow de entrega `.github/workflows/cd.yml`: publicación en GHCR con tags `latest`/`sha-<commit>`, despliegue kind con Istio y smoke test, y despliegue EKS opcional.
- Auditoría programada `.github/workflows/security-audit.yml`: dependency review, Gitleaks, Trivy y Snyk opcional.
- Dockerfiles multi-stage para los 8 microservicios y el frontend, con runtime JRE Alpine/nginx, usuario no-root, healthcheck y labels de imagen.
- Compose de aplicaciones (`infra/apps/compose.yml`) y scripts de arranque local.
- Manifiestos Kubernetes en `deploy/k8s/`: namespace, ConfigMap/Secret de ejemplo, Deployments, Services, probes, recursos, HPA, PDB y NetworkPolicy.
- Overlays `kind` y `eks`; configuración de clúster EKS en `deploy/aws/eksctl-cluster.yaml`.
- Istio en `deploy/istio/`: Gateway, VirtualService, DestinationRule, PeerAuthentication STRICT, AuthorizationPolicy y Telemetry.
- Documentación: README, `CONTRIBUTING.md`, `docs/branching.md`, `docs/pauta.md`, guion y preguntas de presentación, índice de evidencias y declaración de uso de IA.
- Scripts de apoyo: `scripts/build-images.sh`, `scripts/smoke-test.sh`, `scripts/audit.sh` y utilidades de CI.

### Changed

- README reemplazado por la documentación del EFT (arquitectura, inicio rápido, despliegue, pipeline y mapeo de indicadores).
- Endurecimiento de Dockerfiles: build con cache, labels OCI, usuario sin privilegios y healthcheck.
- Configuración de aplicaciones alineada con los manifiestos (perfil `docker`, hosts de RabbitMQ/Kafka, probes de Actuator).

### Security

- Gitleaks bloqueante para secretos y Trivy filesystem bloqueante para CRITICAL.
- `.gitignore` amplía la exclusión de `.env`, `*.pem`, `*.jks`, `*.p12`, kubeconfig, credenciales AWS y secretos de `deploy/`.
- Pods con `runAsNonRoot`, `allowPrivilegeEscalation: false`, capacidades eliminadas y `seccompProfile: RuntimeDefault`.
- mTLS STRICT entre workloads del namespace.

### Documented

- Flujo Git Flow, Conventional Commits, PR, revisión, tags y trazabilidad commit → imagen → despliegue.
- Evidencia runtime de Kafka/DLT del 2026-11-30 en `docs/EP5-evidencia-runtime.md`.
- Límites del Learner Lab y plan B de presentación.

### Known limitations

- Sonar es opcional y no hay quality gate ejecutado sin `SONAR_TOKEN`.
- Cobertura de tests concentrada en notify y mqadmin; no cubre todos los servicios ni el frontend.
- El merge de la feature a `develop`/`main` y el tag `v1.0.0` son pasos pendientes de ejecutar y evidenciar.
- El canary de Istio está preparado, no activo; solo existe `v1`.
- La publicación de imágenes y el despliegue continuo dependen de registry/credenciales y de una corrida real de CD.
- CloudWatch y los dashboards requieren un clúster activo; no se presentan capturas inexistentes.

