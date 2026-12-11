# Despliegue Kubernetes / Istio — EFT Demo

Guía operativa. Arquitectura y decisiones: [../docs/kubernetes.md](../docs/kubernetes.md)
y [../docs/istio.md](../docs/istio.md).

## Requisitos

- Docker Desktop con ≥4 GB (con 3.9 GB usa el subset de 4 servicios).
- `kubectl`, `kind`, `istioctl` 1.32 y `eksctl` (solo EKS). En Windows pueden no estar
  en PATH: exporta `KIND` y `ISTIOCTL` con la ruta completa.
- Imágenes GHCR públicas para EKS, o cambia el overlay por tu registro.

## Kind (demo local)

```bash
chmod +x scripts/*.sh
scripts/deploy-kind.sh --subset bff,orders,catalog,frontend
```

Opciones: `--skip-build`, `--no-addons`, `--cluster <nombre>`, `--port <local>`.
El script es idempotente: si el clúster o Istio ya existen, los reutiliza.

- Clúster: `eft-eft-demo`, un nodo, puertos `8080:80` y `8443:443`.
- Istio perfil `demo` + addons prometheus, kiali y grafana.
- Imágenes: `scripts/build-images.sh` construye `eft/<servicio>:local` y las carga
  con `kind load docker-image` (sin registry).
- Secreto demo: `eft` / `eftpass`, `AZURE_TENANT_ID=demo` (el perfil local no valida JWT).
- Topics de Kafka: `orders.events`, `orders.events.DLT`, `audit.timeline`,
  `audit.timeline.DLT` (3 particiones, factor 1).

Acceso tras el script:

```bash
kubectl -n istio-system port-forward svc/istio-ingressgateway 8080:80
# http://localhost:8080
```

Si el clúster ya existe y solo cambiaste código:

```bash
scripts/build-images.sh --subset bff,orders,catalog,frontend --load-kind eft-eft-demo
kubectl -n eft-demo rollout restart deploy/bff deploy/orders deploy/catalog deploy/frontend
```

## EKS

```bash
# 1. Crear el clúster (roles existentes del lab; sustituye el account id)
sed -i 's/000000000000/<ACCOUNT_ID>/' deploy/aws/eksctl-cluster.yaml
eksctl create cluster -f deploy/aws/eksctl-cluster.yaml

# 2. Desplegar
export AZURE_TENANT_ID=<tenant>
export API_CLIENT_ID=<client-id>
scripts/deploy-eks.sh
```

- Overlay `deploy/k8s/overlays/eks`: imágenes GHCR y perfil `docker` (JWT Azure AD).
- No se crean roles IAM ni el clúster desde el script.
- Antes de aplicar, ajusta `CORS_ORIGINS` en `deploy/k8s/base/config.yaml` al host del
  LoadBalancer (o añade un patch en el overlay). El script imprime el hostname al final.
- Si las imágenes GHCR son privadas, crea un `imagePullSecret` y referéncialo en los
  Deployments (no incluido para no versionar credenciales).

## Secreto

Los scripts lo crean desde variables:

```bash
RABBITMQ_USER=eft RABBITMQ_PASSWORD=eftpass \
AZURE_TENANT_ID=<tenant> API_CLIENT_ID=<client-id> scripts/deploy-kind.sh --skip-build
```

Manual:

```bash
cp deploy/k8s/base/secret.example.yaml /tmp/secret.yaml   # rellena valores
kubectl apply -f /tmp/secret.yaml
```

`deploy/**/secret.yaml` está ignorado por git. No subas secretos reales.

## Validación y operación

```bash
kubectl kustomize deploy/k8s/overlays/kind >/dev/null
kubectl kustomize deploy/k8s/overlays/eks  >/dev/null
kubectl apply --dry-run=server -k deploy/k8s/overlays/kind   # requiere clúster
docker run --rm -v "$PWD:/repo" ghcr.io/yannh/kubeconform:latest \
  -strict -summary -ignore-missing-schemas /repo/deploy/k8s
kubectl -n eft-demo get pods,hpa,pdb
kubectl -n eft-demo logs deploy/bff --tail=50
```

En kind no hay metrics-server: las HPA quedan en `<unknown>` y el overlay fija
`min=max=1`. Tampoco se aplican NetworkPolicy (kindnet). En EKS ambas cosas funcionan.

## Limpieza

```bash
scripts/cleanup.sh                 # borra el clúster kind
scripts/cleanup.sh --eks --yes     # borra también EKS
```

Muestra (sin borrar) los comandos para revisar balanceadores y log groups. No toca
recursos de otros proyectos.

