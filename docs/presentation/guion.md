# Guion de presentación — EFT DevOps EFT Demo

Duración objetivo: **7 min 30 s** (margen para 6–8 min). La presentación es individual; el guion prioriza demostrar decisiones y evidencia, no leer diapositivas.

## Antes de entrar

| Recurso | Verificación |
|---|---|
| Terminal 1 | `kubectl get pods -A` responde; si no, usar plan B |
| Terminal 2 | `docker compose -f infra/apps/compose.yml ps` o `docker ps` |
| Navegador | GitHub Actions con la última corrida de CI abierta |
| Navegador | Kiali, Grafana o Prometheus si el clúster está arriba |
| Archivos | `deploy/k8s/`, `deploy/istio/`, `deploy/observability/`, `docs/pauta.md` |
| Plan B | Manifiestos y logs de CI descargados/localizados, sin depender de internet |

Regla: si un comando falla en vivo, no se improvisa una captura. Se explica qué debía mostrar y se pasa al plan B.

## Estructura y tiempos

| # | Bloque | Tiempo | Acumulado |
|---|---|---:|---:|
| 1 | Contexto y arquitectura | 30 s | 0:30 |
| 2 | Git Flow y trazabilidad | 60 s | 1:30 |
| 3 | Docker | 60 s | 2:30 |
| 4 | CI/CD y seguridad | 90 s | 4:00 |
| 5 | Kubernetes e Istio | 90 s | 5:30 |
| 6 | Observabilidad | 90 s | 7:00 |
| 7 | Cierre | 30 s | 7:30 |

## 1. Contexto y arquitectura (30 s)

**Mostrar:** `README.md`, sección Arquitectura, con el diagrama Mermaid.

**Decir:**
- EFT Demo es una app minima (microservicio Spring Boot + frontend nginx) usada como objetivo del pipeline para demostrar el ciclo DevOps completo.
- El frontend entra por el Istio Gateway al BFF; el BFF enruta a los servicios. RabbitMQ maneja comandos de notificación y Kafka los eventos de dominio.
- El objetivo del EFT no es la funcionalidad de negocio, sino demostrar el ciclo DevOps: ramas, CI, imágenes, despliegue, malla y observabilidad.

**Transición:** "Para que ese ciclo sea auditable, partimos por el flujo de ramas".

## 2. Git Flow y trazabilidad (60 s)

**Mostrar:** `docs/branching.md` (tabla de ramas) y una rama/PR en GitHub si está publicado.

**Decir:**
- Se eligió Git Flow: `main` estable, `develop` de integración, `feature/*`, `release/*` y `hotfix/*`.
- La feature del EFT es `feature/eft-devops-completo`; se integrará por PR a `develop` y luego `develop` → `main` con tag `v1.0.0`.
- Cada PR exige CI en verde y revisión. Los commits siguen Conventional Commits.
- Trazabilidad: SHA del commit → corrida de CI → tag de imagen con el SHA → rollout en Kubernetes. Hoy el CI construye la imagen; la publicación en un registry es el paso de CD que se documenta aparte.

**Si preguntan por trunk-based:** "Sería más rápido, pero exige feature flags y tests maduros; acá necesitamos releases y hotfix explícitos para la evaluación".

## 3. Docker (60 s)

**Mostrar:** un Dockerfile de microservicio y otro del frontend; luego `docker images` si está disponible.

**Decir:**
- Todos los servicios usan build multi-stage: Maven/Node en la etapa de build y JRE Alpine/nginx en runtime.
- La imagen final no lleva Maven, Node ni el código fuente; solo el JAR o el build de Angular. Eso reduce tamaño y superficie de ataque.
- `infra/apps/compose.yml` levanta los 8 servicios de aplicación con variables de entorno; servicios de apoyo (referencia) tienen compose separados.
- En CI, la matriz `docker-build` construye las 9 imágenes y falla si alguna no compila.

**No afirmar:** que la imagen corre como non-root si el Dockerfile no lo declara; si se pregunta, revisar `USER` en el archivo y reconocer la brecha.

**Comando de respaldo:** `docker build -t eft/orders:local eft-demo-service`.

## 4. CI/CD y seguridad (90 s)

**Mostrar:** `.github/workflows/ci.yml` y la última corrida en GitHub Actions (si existe).

**Decir:**
- El pipeline corre en push a `develop`, `feature/**`, `hotfix/**` y en PR a `main`/`develop`.
- `build-test`: compila, ejecuta tests y genera JaCoCo. Sonar se ejecuta solo si hay `SONAR_TOKEN`; si no, se omite y no hay quality gate.
- `security`: Gitleaks bloquea si encuentra secretos; Trivy filesystem bloquea con CRITICAL; Trivy config es informativo; kubeconform valida los manifiestos si existe `deploy/k8s`.
- `docker-build`: construye las 9 imágenes sin publicarlas. El push y el despliegue son el siguiente eslabón (CD).
- La seguridad se aplica en tres capas: secretos en el repo, vulnerabilidades de dependencias/imágenes y configuración de Kubernetes.

**Frase clave:** "Los gates que bloquean son Gitleaks y Trivy CRITICAL; Sonar hoy es opcional, y lo digo explícitamente".

## 5. Kubernetes e Istio (90 s)

**Mostrar:** `deploy/k8s/` (deployment, service, probes, HPA/PDB si existen), `deploy/istio/` (Gateway, VirtualService, PeerAuthentication, AuthorizationPolicy).

**Decir:**
- Los microservicios se despliegan con Deployments y Services; el BFF se publica por el Istio Gateway.
- Cada contenedor declara requests/limits; las probes usan `/actuator/health`. HPA escala por CPU/memoria y PDB protege la disponibilidad durante drenajes, si los manifiestos lo incluyen.
- Istio aporta mTLS STRICT entre pods y una AuthorizationPolicy que solo permite ingress y el propio namespace. El canary por pesos está preparado en el VirtualService, pero no está activo: hoy solo hay `v1`.
- El mismo manifiesto base se usa en kind y EKS; cambian el registro de imágenes, el StorageClass y el LoadBalancer.

**Demo si el clúster responde:**

```bash
kubectl get pods -A
kubectl get peerauthentication,authorizationpolicy -A
kubectl get virtualservice -A
```

**Si no responde:** abrir los YAML y explicar los campos `selector`, `port`, `principals`, `mtls`, `weight`. No mostrar capturas que no existan.

## 6. Observabilidad (90 s)

**Mostrar:** Kiali (topología/errores), Grafana/Prometheus (una consulta), logs de aplicación y CloudWatch si está configurado.

**Decir:**
- Hay dos planos: métricas de malla (request rate, error rate, latencia, mTLS) y métricas de infraestructura/aplicación (CPU, memoria, JVM, GC, disponibilidad).
- Prometheus scrapea los endpoints; Grafana muestra dashboards; Kiali valida configuración de Istio y topología.
- CloudWatch cubre logs/métricas de AWS cuando el despliegue es EKS; no reemplaza a Prometheus, lo complementa.
- La trazabilidad de negocio se apoya en `correlationId` y en el tópico `audit.timeline`.

**Demo sugerida:** una consulta `rate(...)` o el gráfico de latencia p95; si no hay clúster, mostrar el dashboard local o el archivo de configuración.

## 7. Cierre (30 s)

**Decir:**
- "El EFT deja un ciclo reproducible: Git Flow, CI con gates, imágenes multi-stage, manifiestos K8s/Istio y observabilidad."
- "Lo que está validado es el flujo Kafka/DLT y la infraestructura local; lo que depende del clúster se demuestra con manifiestos y plan B. Las brechas están en `docs/pauta.md`: Sonar opcional, cobertura parcial y CD sin registry."
- "La mejora siguiente es publicar imágenes con digest, activar Sonar con quality gate y automatizar el rollout con verificación y rollback."

## Plan B si el clúster no está disponible

| Si falla | Qué mostrar | Qué decir |
|---|---|---|
| `kubectl` sin contexto | `deploy/k8s/` y `deploy/istio/` en el editor | "El manifiesto declara probes, recursos y políticas; el clúster del Learner Lab no está activo en este momento" |
| Istio/Kiali no responde | YAML de `PeerAuthentication` y `AuthorizationPolicy` | "mTLS STRICT y allow-list por principal; la topología se valida con Kiali cuando el clúster está arriba" |
| Grafana/Prometheus caídos | `deploy/observability/` y una consulta PromQL del archivo | "El scraping y los dashboards están definidos; la captura real queda pendiente" |
| Sin internet/GitHub | Logs de CI descargados y `docker images` local | "La corrida está en el artifact; muestro el resumen de jobs y gates" |
| Sin Docker | Dockerfiles y `compose.yml` | "El build multi-stage está definido; no ejecuto Docker en este equipo" |

## Preguntas de enlace

- Si el docente interrumpe en arquitectura → responder y volver con "eso se conecta con Istio, que es el siguiente bloque".
- Si pregunta por costos → responder y seguir; el detalle está en `docs/presentation/preguntas.md` (pregunta 13).
- Si pregunta por una brecha → reconocerla y citar `docs/pauta.md`; no discutir.

## Ensayo

1. Cronometrar cada bloque; si un bloque se pasa 15 s, recortar la demo, no la explicación.
2. Ensayar el plan B sin clúster al menos una vez.
3. Verificar que cada archivo abierto existe en la ruta indicada.
4. No memorizar el guion palabra por palabra; memorizar la secuencia y las tres cifras clave (9 imágenes, 3 gates, 7 bloques).



