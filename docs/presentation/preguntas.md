# Preguntas probables del docente

Respuestas cortas, con la evidencia que se puede abrir en pantalla. Si algo no se ejecutó, se dice.

## 1. ¿Por qué Git Flow y no trunk-based?

Porque el EFT exige demostrar ramas, PR, revisión, checks y tags, y porque hay una línea estable (`main`) que no debe mezclarse con la integración (`develop`). Git Flow separa feature, release y hotfix; trunk-based exige feature flags, CI muy rápido y tests maduros que el proyecto todavía no tiene. La decisión y el costo están en `docs/branching.md`.

**Evidencia:** `docs/branching.md`, tabla comparativa y ramas; `.github/workflows/ci.yml` (triggers por rama).

## 2. ¿Los contenedores son multi-stage y non-root?

Sí. Cada microservicio usa una etapa Maven y una etapa JRE Alpine; el frontend usa Node y nginx. La imagen final no lleva Maven, Node ni el código fuente. Los Dockerfiles crean un usuario sin privilegios (`USER app` / `USER nginx`) y Kubernetes refuerza con `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [ALL]` y `seccompProfile: RuntimeDefault`.

**Evidencia:** `eft-demo-service/Dockerfile` líneas 2–22; `deploy/k8s/base/apps.yaml` (`securityContext`).

## 3. ¿Cómo se ejecutan los tests dentro del contenedor?

No se ejecutan dentro de la imagen. El Dockerfile compila con `-DskipTests` para separar build de test; el CI corre `mvn test` en el runner con Java 21 y genera JaCoCo. Es intencional: la imagen de runtime no debe cargar Maven ni el código de tests, y un test lento no debe inflar el build. Para probar local: `mvn -B -ntp test`; para una corrida aislada con Maven en Docker: `docker run --rm -v "$PWD:/src" -w /src maven:3.9-eclipse-temurin-21 mvn -B test`.

**Evidencia:** Dockerfiles; `.github/workflows/ci.yml` job `build-test`; `eft-demo-service/src/test`, `eft-demo-service/src/test`.

## 4. ¿Sonar, Trivy y Gitleaks bloquean el pipeline?

Gitleaks sí: corre con `--exit-code 1` y falla ante secretos. Trivy filesystem sí: severidad CRITICAL, `ignore-unfixed`, `exit-code 1`. Trivy config es informativo (`exit-code 0`) y kubeconform bloquea si los manifiestos son inválidos. Sonar es **opcional**: se ejecuta solo si existe `SONAR_TOKEN`; sin token, el paso se omite y no hay quality gate. No se presenta Sonar como bloqueante.

**Evidencia:** `.github/workflows/ci.yml` jobs `security` y `build-test`; `docs/ci-cd.md` sección 1.

## 5. ¿Qué hacen HPA, PDB y las probes?

HPA escala bff, orders, catalog y frontend de 2 a 6 réplicas al 70% de CPU. PDB fija `minAvailable: 1` para que un drain no tumbe el servicio completo. Readiness y liveness usan `/actuator/health/readiness` y `/actuator/health/liveness`, habilitados con `MANAGEMENT_ENDPOINT_HEALTH_PROBES_ENABLED=true`. En kind el overlay deja 1 réplica y HPA fijo para caber en el equipo local.

**Evidencia:** `deploy/k8s/base/scaling.yaml`; `deploy/k8s/base/apps.yaml`; `deploy/k8s/base/config.yaml`; `deploy/k8s/overlays/kind/kustomization.yaml`.

## 6. ¿Cómo se aplican mTLS y AuthorizationPolicy?

`PeerAuthentication` en modo `STRICT` en el namespace: el tráfico entre pods debe ir cifrado con identidad de workload. La `AuthorizationPolicy` permite solo origen `istio-system` (ingress) y pods del mismo namespace; el resto se deniega. Es una allow-list por namespace, no una política fina por ruta o por servicio: esa granularidad es una mejora pendiente. El Gateway actual publica HTTP en el puerto 80; TLS en el borde se delegaría a un balanceador o cert-manager.

**Evidencia:** `deploy/istio/security.yaml`; `deploy/istio/gateway.yaml`.

## 7. ¿El canary está activo?

No. Hoy hay una sola versión (`version=v1`). El `VirtualService` y el `DestinationRule` dejan preparado el mecanismo: se crea un Deployment `v2`, se agrega el subset y se reemplaza la ruta por pesos 90/10. El procedimiento está comentado en el manifiesto y documentado en `docs/istio.md`; no se afirma que se haya ejecutado.

**Evidencia:** `deploy/istio/virtualservice.yaml` (comentario de canary); `deploy/istio/destinationrule.yaml` (subset `v1`).

## 8. ¿Qué aportan Kiali, Prometheus, Grafana y CloudWatch?

Prometheus recolecta métricas; Grafana las visualiza; Kiali valida la configuración de Istio y muestra topología, errores y latencia entre servicios. CloudWatch cubre logs/métricas del entorno AWS cuando el despliegue es EKS. No son intercambiables: Kiali/Prometheus miran la malla y el clúster; CloudWatch mira recursos AWS. La integración CloudWatch depende de la configuración del clúster y no se presenta como capturada si no hay evidencia.

**Evidencia:** `deploy/istio/telemetry.yaml`; `deploy/observability/` y `docs/observability.md` (según disponibilidad); `docs/evidence/README.md`.

## 9. ¿Diferencia entre métricas de malla y de infraestructura?

Las de malla (Istio/Envoy) responden "cuántas requests, qué error rate, qué latencia p95, qué conexiones mTLS". Las de infraestructura/aplicación responden "CPU, memoria, JVM/GC, réplicas, nodos, disponibilidad". Las primeras detectan un problema de comunicación o de versión; las segundas, falta de recursos o un proceso degradado. Se correlacionan por namespace, workload y versión.

**Evidencia:** `deploy/istio/telemetry.yaml`; config de Prometheus/Grafana en `deploy/observability/`; métricas de contenedor del clúster.

## 10. ¿Cómo se relaciona la auditoría con ISO 27001 o NIST?

El sistema registra eventos de negocio en `audit.timeline` con actor, tipo, entidad, timestamp y `correlationId`; el servicio de auditoría es de solo lectura. Eso se alinea con el principio de trazabilidad y monitoreo de ISO 27001 (registro y revisión de eventos) y con NIST CSF (DE.AE/DE.CM). No es una certificación ni un WORM: la retención es de 30 días y la inmutabilidad/gestión de acceso a nivel de producción son mejoras, no hechos desplegados.

**Evidencia:** `docs/audit.md`; `infra/kafka/compose.yml` (retención de `audit.timeline`); `eft-demo-service`; `docs/EP5-evidencia-runtime.md`.

## 11. ¿Cómo se hace rollback?

Aplicativo: `kubectl -n eft-demo rollout undo deployment/<servicio>`. Por imagen: volver al tag `sha-<commit-anterior>` o re-ejecutar CD sobre el commit bueno. Por infraestructura: `git revert` del PR y redeploy. La base de datos es el punto delicado: si el cambio incluye una migración incompatible, el rollback de la app no alcanza y hay que restaurar/compensar datos.

**Evidencia:** `docs/ci-cd.md` sección 5; historial de rollouts en Kubernetes.

## 12. ¿Cómo se manejan los secretos?

En GitHub se usan Secrets (`SONAR_TOKEN`, credenciales AWS, etc.) y nunca se versionan. En Kubernetes se referencia un `Secret` (`eft-demo-secrets`) creado fuera del repo; el ejemplo está en `deploy/k8s/base/secret.example.yaml` y `.gitignore` bloquea `secret.yaml`, `.env`, `*.pem`, `*.jks` y `*.p12`. Un Secret de Kubernetes es base64, no cifrado por sí solo: para producción se recomienda External Secrets/Sealed Secrets, KMS y rotación. Gitleaks es la red de seguridad del repo.

**Evidencia:** `.gitignore`; `deploy/k8s/base/secret.example.yaml`; `docs/security.md`; job `security`.

## 13. ¿Cuánto cuesta y cómo se limpia el Learner Lab?

El laboratorio da cerca de US$100; NAT Gateway, RDS y clústeres encendidos consumen crédito aunque se cierre la sesión. La limpieza es: `kind delete cluster --name eft-eft-demo` para local; `eksctl delete cluster -f deploy/aws/eksctl-cluster.yaml` para EKS; liberar Elastic IP; detener EC2; borrar volúmenes/log groups que no se usen; fijar retención de CloudWatch. No se debe dejar el clúster corriendo entre sesiones.

**Evidencia:** `docs/AWS-despliegue.md` (limitaciones); `deploy/aws/eksctl-cluster.yaml`; README sección Learner Lab.

## 14. ¿Cuáles son las limitaciones del Learner Lab?

Sesiones de ~4 horas, EC2 que se detienen y cambian de IP, cuotas de instancia, crédito limitado y roles IAM precreados. EKS puede no estar disponible o no alcanzar la cuota; por eso kind es el entorno reproducible y EKS queda como despliegue opcional. No hay SLA ni tráfico real; las métricas y capturas dependen de que el clúster esté arriba en ese momento.

**Evidencia:** `docs/AWS-despliegue.md`; `deploy/aws/eksctl-cluster.yaml`; `docs/presentation/guion.md` (plan B).

## 15. ¿Por qué un BFF y no llamar a cada microservicio desde Angular?

Porque el frontend necesita una sola entrada, CORS controlado, validación JWT y agregación de datos. El BFF centraliza `/api/**`, aplica seguridad y oculta los puertos internos; además evita que Angular conozca la topología. No reemplaza a un API Gateway de infraestructura: en AWS el API Gateway puede autenticar y enrutar al BFF, pero la lógica de composición queda en el BFF.

**Evidencia:** `eft-demo-service/`; `eft-demo-service/src/main/resources/application.yml`; diagrama del README.

## 16. ¿Por qué servicios de apoyo (referencia) a la vez?

RabbitMQ es una cola de trabajo: ordena comandos, permite ACK/NACK, reintentos y DLQ; encaja con notificaciones (email, cocina, boleta). Kafka es un log distribuido con retención y particiones: encaja con eventos de dominio, auditoría y KPIs, donde varios consumidores leen el mismo evento y se puede reprocesar. Usar solo uno para todo simplificaría la operación, pero perdería una de las dos semánticas.

**Evidencia:** `infra/mq/compose.yml`; `infra/kafka/compose.yml`; `docs/EP3-rabbitmq.md`; `docs/EP5-evidencia-runtime.md`.

## 17. ¿Cómo se evita perder o duplicar mensajes?

En notify el ACK es manual: se confirma solo después de procesar. Un error no recuperable va a DLQ con `basicNack` sin requeue; uno transitorio se republica con `x-retry-count` hasta 3 y luego va a DLQ. `IdempotencyGuard` registra el `messageId` y evita repetir el trabajo; un duplicado se confirma sin reprocesar. Los tests `MessageAcknowledgerTest` cubren ACK, duplicado, DLQ y reintento.

**Evidencia:** `eft-demo-service/src/main/java/.../messaging/MessageAcknowledger.java`, `IdempotencyGuard.java`; `MessageAcknowledgerTest.java`; `docs/EP3-rabbitmq.md`.

## 18. ¿Cómo se traza un commit hasta el pod?

El commit tiene SHA; CI construye y etiqueta la imagen con ese SHA; CD publica `sha-<commit>` y despliega esa referencia; el rollout y los labels del pod permiten verificarlo con `kubectl describe`. Los Dockerfiles aceptan `BUILD_REVISION`/`BUILD_VERSION` para labels de imagen. El eslabón "publicar y desplegar" depende de que CD y el registry estén configurados; si no se ejecutó, la trazabilidad llega hasta la imagen construida por CI.

**Evidencia:** `.github/workflows/ci.yml`; `docs/ci-cd.md` sección 5; `deploy/k8s/base/apps.yaml`; Dockerfiles.

## 19. ¿Qué cambia entre kind y EKS?

El manifiesto base es el mismo; cambia el overlay. En kind se usan imágenes `eft/<servicio>:local`, 1 réplica, HPA fijo y no hay LoadBalancer real. En EKS se usan imágenes de GHCR, 2–6 réplicas, nodos `t3.large` (2–4), LoadBalancer de AWS, OIDC/IRSA y métricas del clúster. kind sirve para demostrar el flujo sin costo; EKS demuestra la integración cloud, pero depende de la cuota y el crédito del laboratorio.

**Evidencia:** `deploy/k8s/overlays/kind/`; `deploy/k8s/overlays/eks/`; `deploy/aws/eksctl-cluster.yaml`.

## 20. ¿Qué mejorarías si tuvieras más tiempo?

Primero, cerrar las brechas que la pauta ya identifica: quality gate real de Sonar, cobertura en todos los servicios, CD ejecutado con evidencia y TLS en el Gateway. Después: alinear el UID del contenedor con el `runAsUser` de Kubernetes, añadir NetworkPolicy, External Secrets, métricas de aplicación (Micrometer/Prometheus) además de las de malla, y alertas con runbook. También automatizar la limpieza del laboratorio para no quemar crédito.

**Evidencia:** `docs/pauta.md` (brechas); `docs/ci-cd.md`; `deploy/k8s/base/network.yaml`.

