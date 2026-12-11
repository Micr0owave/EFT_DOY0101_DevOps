# Mapeo de la pauta EFT (IE1–IE16)

Ponderación total: **20% encargo + 80% presentación**. La presentación es individual y oral, con 6–8 minutos de preguntas y demostración.

> El texto oficial de cada indicador no está incluido en el repositorio. La columna **Foco** resume el aspecto técnico con el que se preparó la evidencia y la ponderación entregada por el docente. Si la pauta oficial usa otra redacción, se ajusta el rótulo sin cambiar la evidencia.

## Pesos de la presentación

| IE | Peso | IE | Peso |
|---|---:|---|---:|
| IE1 | 3% | IE10 | 15% |
| IE2 | 4% | IE11 | 15% |
| IE3 | 3% | IE14 | 10% |
| IE6 | 10% | IE15 | 5% |
| IE8 | 10% | IE16 | 5% |
| **Total** | | | **80%** |

El encargo (20%) considera IE1–IE10, IE12 e IE13. El detalle porcentual por indicador en el encargo no está en el repositorio; no se inventa.

## Tabla IE1–IE16

Estados: **Validado** = ejecutado con evidencia verificable; **Implementado** = existe en el repositorio pero no hay corrida registrada; **Parcial** = cubre solo una parte; **Documentado** = explicado sin artefacto ejecutable; **Pendiente** = no existe o no se ejecutó.

| IE | Foco | Evidencia concreta | Peso | Estado |
|---|---|---|---|---|
| IE1 | Contexto, problema y arquitectura | `README.md` (diagrama Mermaid, stack, servicios); `infra/apps/compose.yml`; `docs/EP3-rabbitmq.md` | Encargo + pres. 3% | Implementado |
| IE2 | Configuración y flujo de ramas | `docs/branching.md`; ramas `main`, `develop`, `feature/eft-devops-completo`; `.github/workflows/ci.yml` (triggers por rama) | Encargo + pres. 4% | Parcial: ramas creadas, merge/tag pendientes |
| IE3 | Integración y entrega continua | `.github/workflows/ci.yml` jobs `build-test`, `security`, `docker-build`; `docs/ci-cd.md` | Encargo + pres. 3% | Implementado; sin corrida en GitHub registrada |
| IE4 | Pruebas automatizadas | `eft-demo-service/src/test/java/.../MessageAcknowledgerTest.java`, `NotifyControllerTest.java`; `eft-demo-service/src/test/java/.../QueueControllerTest.java`, `RabbitAdminServiceTest.java`; comando `mvn -B -ntp test`; artefactos JaCoCo del job `build-test` | Encargo | Parcial: solo notify y mqadmin; cobertura global baja |
| IE5 | Calidad estática | Paso `SonarQube scan (optional)` en `.github/workflows/ci.yml`; se omite si falta `SONAR_TOKEN` | Encargo | Pendiente: no hay quality gate ejecutado |
| IE6 | Contenerización | Dockerfiles multi-stage y non-root en cada microservicio y `eft-demo-frontend/Dockerfile`; `infra/apps/compose.yml`; job `docker-build` con matriz de 9 imágenes; `docs/containers.md` | Encargo + pres. 10% | Implementado; build local/CI sin registro de ejecución |
| IE7 | Seguridad de la cadena de suministro | Gitleaks `--exit-code 1`; Trivy fs CRITICAL bloqueante; Trivy config informativo; `security-audit.yml`; `.gitignore`; `docs/security.md` | Encargo | Implementado (definido); corrida real pendiente |
| IE8 | Kubernetes y EKS | `deploy/k8s/base` + overlays `kind`/`eks`; `deploy/aws/eksctl-cluster.yaml`; kubeconform en `ci.yml`; `docs/kubernetes.md` | Encargo + pres. 10% | Implementado en repo; clúster por validar |
| IE9 | Configuración y secretos | `.gitignore` (`deploy/**/secret.yaml`, `*.pem`, `.env`); `deploy/k8s/base/config.yaml`, `secret.example.yaml`; `docs/security.md` | Encargo | Implementado; secretos reales fuera del repo |
| IE10 | Observabilidad | `deploy/observability/`; telemetría Istio (`deploy/istio/telemetry.yaml`); actuator `health,info`; `docs/observability.md` | Encargo + pres. 15% | Por validar: dashboards y scraping dependen del despliegue |
| IE11 | Service mesh Istio | `deploy/istio/`: Gateway, mTLS STRICT, AuthorizationPolicy, Telemetry; canary preparado; `docs/istio.md` | Pres. 15% | Implementado en repo; validación en clúster pendiente |
| IE12 | Documentación técnica | `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/branching.md`, guion y preguntas | Encargo | Implementado |
| IE13 | Auditoría y trazabilidad | Tópico `audit.timeline`; `eft-demo-service`; `docs/audit.md`; evidencia runtime en `docs/EP5-evidencia-runtime.md` (2026-11-30) | Encargo | Validado el flujo Kafka/DLT; capturas pendientes |
| IE14 | Demostración y dominio técnico | `docs/presentation/guion.md` (7–8 min, orden y plan B); `docs/presentation/preguntas.md` | Pres. 10% | Preparado; demo pendiente de ensayo |
| IE15 | Uso responsable de IA | `docs/uso-ia.md`; `CONTRIBUTING.md` (autoría y revisión) | Pres. 5% | Documentado |
| IE16 | Conclusiones y mejora continua | Cierre del guion; preguntas 19–20; sección de limitaciones del README | Pres. 5% | Documentado |

## Evidencia por comando

| Qué se quiere demostrar | Comando | Resultado esperado |
|---|---|---|
| Compila y pasan tests | `mvn -B -ntp test` | `BUILD SUCCESS`; reportes en `target/surefire-reports` |
| Cobertura | `mvn -B -ntp test org.jacoco:jacoco-maven-plugin:0.8.12:report` | `target/site/jacoco/index.html` |
| Imagen multi-stage | `docker build -t eft/orders:local eft-demo-service` | Build exitoso sin Maven local |
| Flujo RabbitMQ/DLQ | `.\scripts\prueba_flujo.ps1` o `bash scripts/prueba-flujo.sh` | Logs `[EMAIL]`, `[COCINA]`, `[BOLETA]`; DLQ visible en `q.cmd.*.dlq` |
| Kafka runtime | Ver `docs/EP5-evidencia-runtime.md` | Tópicos, consumer groups, DLT y pedido procesado |
| Seguridad | Job `security` en GitHub Actions | Gitleaks/Trivy sin hallazgos críticos o fallo del job |
| Kubernetes | `kubectl apply -k deploy/k8s/overlays/kind` y `kubectl -n eft-demo get pods` | Pods `Running`/`Ready`; rollout exitoso |

Estos comandos son la forma de obtener la evidencia; no se afirman resultados que no estén registrados en `docs/evidence/README.md`.

## Brechas reconocidas

1. **IE5 (Sonar):** el paso es opcional y no hay `SONAR_TOKEN` configurado; sin token, el pipeline lo omite y no existe quality gate.
2. **IE4 (tests):** hay pruebas en notify y mqadmin, pero no en todos los servicios ni en el frontend. La cobertura global no se presenta como alta.
3. **IE2 (Git Flow):** las ramas existen, pero el merge a `develop`/`main` y el tag `v1.0.0` están pendientes de ejecutar y capturar.
4. **IE8/IE11:** los manifiestos están implementados, pero no hay una corrida en clúster registrada. **IE10** depende de que el stack de observabilidad esté desplegado. kind permite demostrarlo; EKS depende del Learner Lab.
5. **IE13 (auditoría):** el flujo Kafka está validado; la retención, inmutabilidad y controles de acceso a nivel de producción son una mejora, no un hecho desplegado.

## Cómo se defiende

- Para cada IE, abrir el archivo o ejecutar el comando de la tabla, no una captura genérica.
- Si algo no se ejecutó, decirlo: "está definido en el repositorio, la corrida queda pendiente". Una brecha reconocida vale más que una afirmación falsa.
- El orden de la presentación y los tiempos están en `docs/presentation/guion.md`; las respuestas ensayadas, en `docs/presentation/preguntas.md`.

