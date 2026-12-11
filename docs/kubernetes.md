# Kubernetes — EFT Demo

Despliegue de los 1 microservicio Spring Boot + frontend nginx sobre Kubernetes, con
Kustomize para separar `base`, `kind` (demo local) y `eks` (perfil seguro).

## Arquitectura

```text
Internet
  └─ Istio ingress gateway (:80)  ── deploy/istio
       ├─ /api  -> Service bff:8080
       └─ /     -> Service frontend:80 -> nginx:8080
BFF -> orders:8081, catalog:8082, audit:8084, report:8085,
       mqadmin:8086, kafkaadmin:8087, notify:8083
Servicios -> rabbitmq:5672 (+15672 management) y kafka:9092
```

- Namespace `eft-demo`, con `istio-injection=enabled`.
- 11 Deployments: 9 de aplicación (`bff`, `orders`, `catalog`, `notify`, `audit`,
  `report`, `mqadmin`, `kafkaadmin`, `frontend`) + `rabbitmq` y `kafka`.
- Imágenes: `ghcr.io/micr0owate/eft-demo-service:latest y ghcr.io/micr0owate/eft-demo-frontend:latest`. El overlay kind las sustituye
  por `eft/<servicio>:local` con el bloque `images:` de Kustomize.

| Archivo | Contenido |
|---|---|
| `base/namespace.yaml` | Namespace + inyección Istio |
| `base/config.yaml` | ConfigMap `eft-demo-config` + nginx del frontend |
| `base/apps.yaml` | 9 Deployments y Services ClusterIP |
| `base/data.yaml` | RabbitMQ 3.13-management y Kafka KRaft (`apache/kafka:3.9.0`) |
| `base/scaling.yaml` | HPA (CPU 70 %, 2–6) y PDB `minAvailable: 1` |
| `base/network.yaml` | Default-deny + DNS + ingress gateway + mismo namespace + HTTPS |
| `base/secret.example.yaml` | Plantilla del Secret (el real no se versiona) |
| `overlays/kind` | Imágenes locales, perfil `local` (sin JWT), 1 réplica |
| `overlays/eks` | Imágenes GHCR y perfil `docker` (JWT Azure AD) |

## Decisiones

- **Perfiles**: `docker` es el perfil seguro por defecto; kind lo parchea a `local`
  solo para la demo (sin JWT). EKS mantiene `docker`.
- **Secretos**: `eft-demo-secrets` se crea con los scripts o a mano desde
  `secret.example.yaml`. Nunca se versiona (`deploy/**/secret.yaml` está en `.gitignore`).
- **Probes**: `/actuator/health/readiness` y `/actuator/health/liveness`, con
  `MANAGEMENT_ENDPOINT_HEALTH_PROBES_ENABLED=true`.
- **Recursos**: `-Xmx256m` por JVM, requests 100m/384Mi y limits 500m/512Mi; Kafka
  1Gi de límite. Con ~3.9 GB de Docker usa `--subset` (4 servicios) en kind.
- **Frontend**: la imagen escucha en 80; un ConfigMap publica nginx en 8080 y el
  Deployment declara `containerPort: 8080` como pide el caso. El Service sigue en 80.
- **Datos sin persistencia**: `emptyDir` para servicios de apoyo (referencia). En producción:
  StatefulSet + PVC (o un operador). Kafka es single-node KRaft, topics creados por
  los scripts de despliegue.
- **Sin sidecar en datos**: anotación `sidecar.istio.io/inject: "false"` en rabbitmq
  y kafka; no forman parte del tráfico de la malla.
- **NetworkPolicy**: en kind, kindnet no aplica NetworkPolicy; en EKS sí (VPC CNI).
  Las reglas están escritas para EKS y no rompen kind (se ignoran).

## Uso rápido (kind)

```bash
export KIND=/ruta/kind            # si no está en PATH
export ISTIOCTL=/ruta/istioctl
scripts/deploy-kind.sh --subset bff,orders,catalog,frontend
```

Crea el clúster `eft-eft-demo` (puertos 8080:80 y 8443:443), instala Istio demo +
prometheus/kiali/grafana, construye y carga las imágenes, crea namespace/secreto,
aplica `overlays/kind` + `deploy/istio`, espera rollouts y hace smoke.

Detalle: [../deploy/README.md](../deploy/README.md).

## Verificación

```bash
kubectl kustomize deploy/k8s/overlays/kind >/dev/null
kubectl kustomize deploy/k8s/overlays/eks  >/dev/null
kubectl -n eft-demo get pods -o wide          # 2/2 = app + sidecar
kubectl -n eft-demo get hpa,pdb
kubectl -n eft-demo logs deploy/bff -c bff --tail=50
```

Validación estática con kubeconform:

```bash
docker run --rm -v "$PWD:/repo" ghcr.io/yannh/kubeconform:latest \
  -strict -summary -ignore-missing-schemas /repo/deploy/k8s
```

## Escalado y disponibilidad (IE8)

- HPA `bff`, `orders`, `catalog`, `frontend`: CPU 70 %, mínimo 2, máximo 6.
- PDB `minAvailable: 1` en los mismos servicios.
- En kind el overlay fija `minReplicas=maxReplicas=1` y no hay metrics-server: las
  HPA muestran `<unknown>` y no escalan. Es esperado en el demo. Para probar HPA:
  instala `metrics-server` y sube el límite de memoria de Docker.
- EKS usa el metrics-server que trae el clúster (addons por defecto).

## Troubleshooting

| Síntoma | Causa / solución |
|---|---|
| `ImagePullBackOff` en kind | Falta `kind load docker-image`; relanza `scripts/build-images.sh --load-kind eft-eft-demo` |
| Pods `1/1` sin sidecar | Namespace sin `istio-injection=enabled` o pod creado antes; `kubectl rollout restart deploy/<svc> -n eft-demo` |
| `Readiness probe failed: 404` | Faltan los probes de Actuator; revisa `MANAGEMENT_ENDPOINT_HEALTH_PROBES_ENABLED` |
| Kafka `CrashLoopBackOff` | Otro usuario en el `emptyDir` o poco heap; revisa `kubectl logs deploy/kafka` y sube el límite de memoria |
| Frontend 502/503 por el gateway | Pods de frontend en 0 (subset) o nginx no arrancó; `kubectl logs deploy/frontend` |
| HPA `<unknown>` | Sin metrics-server (normal en kind) |
| Poco espacio/memoria en Docker | `scripts/deploy-kind.sh --subset bff,orders,catalog,frontend --no-addons` |
| `permission denied` al ejecutar scripts | `chmod +x scripts/*.sh` (Linux/macOS/Git Bash) |

Mapeo con la pauta: **IE8** HPA/PDB/recursos/NetworkPolicy/securityContext,
**IE10** Kustomize + Istio + probes + despliegue declarativo, **IE12** métricas de
Actuator, Prometheus/Grafana/Kiali y access logs de Envoy.


