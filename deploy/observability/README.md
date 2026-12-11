# Observabilidad de EFT Demo

Artefactos de observabilidad para el clúster EKS `eft-eft-demo` y el namespace
`eft-demo`. No se reinstala Prometheus ni Istio: se usan los addons del perfil
`demo` y se agregan el dashboard de Grafana, el parche de Kiali y el monitoreo de
CloudWatch.

## Componentes

| Componente | Qué aporta | Dónde |
|---|---|---|
| Prometheus (addon de Istio) | Métricas de malla (`istio_*`) y de contenedores (`container_*`) | `istio-system/prometheus` |
| Grafana | Dashboard de golden signals de EFT Demo | `deploy/observability/grafana/` |
| Kiali | Topología, salud y configuración de la malla | `istio-system/kiali` |
| CloudWatch | Container Insights, logs, dashboard y alarmas | `deploy/aws/cloudwatch/` |

## Aplicación rápida

```bash
# Dashboard de Grafana (ConfigMap con label para el sidecar)
kubectl apply -f deploy/observability/grafana/grafana-dashboard-configmap.yaml

# Kiali sin login (solo demo; ver advertencia en el script)
bash scripts/observability/kiali-anonymous.sh

# CloudWatch: primero el agente (requiere el Secret aws-credentials)
kubectl apply -f deploy/aws/cloudwatch/cloudwatch-agent.yaml
bash scripts/cloudwatch/setup.sh

# Port-forward para revisar
kubectl -n istio-system port-forward svc/grafana 3000:3000
kubectl -n istio-system port-forward svc/kiali 20001:20001
kubectl -n istio-system port-forward svc/prometheus 9090:9090
```

- Grafana: http://localhost:3000 (dashboard `EFT Demo — Golden Signals (Istio)`).
- Kiali: http://localhost:20001/kiali/.
- Prometheus: http://localhost:9090.

## Grafana: sidecar vs. addon de Istio

El ConfigMap `eft-demo-golden-signals` lleva `grafana_dashboard: "1"`. Eso lo
carga automáticamente un Grafana con sidecar de dashboards (por ejemplo
`kube-prometheus-stack`). El Grafana del addon de Istio **no** trae ese sidecar:
en ese caso importa `eft-demo-golden-signals.json` desde la UI (Dashboards →
Import) o copia el JSON a mano en el ConfigMap `grafana` del addon. El dashboard
usa una variable de datasource, así que funciona con el datasource `Prometheus`
del addon sin cambiar UIDs.

## CloudWatch

El detalle de credenciales, limitaciones del Learner Lab, grupos de logs,
dashboard y alarmas está en [deploy/aws/cloudwatch/README.md](../aws/cloudwatch/README.md).

## Estado

Definiciones y JSON/YAML validados estáticamente. La ejecución real contra EKS y
CloudWatch queda pendiente mientras la sesión del Learner Lab no tenga
credenciales válidas; no se adjuntan capturas ni resultados inventados.

Guía completa de consultas, diagnóstico y mapeo de indicadores:
el README del repo y los manifiestos de esta carpeta.


