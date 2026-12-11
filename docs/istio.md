# Istio — EFT Demo

Malla para el tráfico norte-sur (gateway) y este-oeste (sidecars) del namespace
`eft-demo`. Se instala con el perfil `demo` de Istio 1.32 desde los scripts.

## Componentes

| Recurso | Nombre | Función |
|---|---|---|
| Gateway | `eft-demo-gateway` | Entrada HTTP :80, selector `istio: ingressgateway`, hosts `*` |
| VirtualService | `eft-demo` | `/api` → `bff:8080`, `/` → `frontend:80`, timeout 10 s, 2 reintentos |
| DestinationRule | `bff`, `orders`, `catalog`, `frontend` | Connection pool, outlier detection, subset `v1` (`version: v1`) |
| PeerAuthentication | `default` | mTLS `STRICT` en todo el namespace |
| AuthorizationPolicy | `allow-ingress-and-namespace` | Solo ingress gateway (`istio-system`) y pods del namespace |
| Telemetry | `default` | Access logs a stdout (JSON) + métricas Prometheus |

Supuestos:

- Los access logs salen en JSON porque la instalación usa
  `meshConfig.accessLogFile=/dev/stdout` y `meshConfig.accessLogEncoding=JSON`.
- `meshConfig.rewriteAppHTTPProbe=true` reescribe las probes al sidecar; sin esto la
  AuthorizationPolicy podría bloquear las probes del kubelet.
- Solo hay una versión desplegada (`version: v1`). El canary está documentado, no activo.

## Aplicar / comprobar

```bash
kubectl apply -k deploy/istio
istioctl analyze -n eft-demo
istioctl proxy-status
kubectl -n eft-demo get peerauthentication,authorizationpolicy,telemetry
kubectl -n eft-demo get virtualservice,destinationrule,gateway
```

Tras el despliegue (kind):

```bash
kubectl -n istio-system port-forward svc/istio-ingressgateway 8080:80
curl -I http://localhost:8080/            # frontend
curl -i http://localhost:8080/api/orders  # bff -> orders
kubectl -n istio-system port-forward svc/kiali 20001:20001
```

## Canary con una segunda versión

No se versiona una v2 porque el caso solo tiene una imagen. El flujo real es:

```bash
# 1. Crear bff-v2 reutilizando el Deployment base, con version=v2
kubectl -n eft-demo get deploy bff -o yaml \
  | sed 's/name: bff/name: bff-v2/; s/version: v1/version: v2/' \
  | kubectl apply -f -

# 2. Añadir el subset v2 al DestinationRule bff
kubectl -n eft-demo patch destinationrule bff --type=merge -p \
  '{"spec":{"subsets":[{"name":"v1","labels":{"version":"v1"}},{"name":"v2","labels":{"version":"v2"}}]}}'

# 3. Pesar el tráfico en el VirtualService (90/10)
kubectl -n eft-demo patch virtualservice eft-demo --type=json -p \
  '[{"op":"replace","path":"/spec/http/0/route","value":[
     {"destination":{"host":"bff","port":{"number":8080},"subset":"v1"},"weight":90},
     {"destination":{"host":"bff","port":{"number":8080},"subset":"v2"},"weight":10}]}]'

# 4. Observar en Kiali y en los access logs; volver a 100/0 o borrar bff-v2
kubectl -n eft-demo delete deploy bff-v2
```

El selector de `bff-v2` debe ser `app: bff` para que el Service reparta entre ambas
versiones; el subset decide cuál recibe tráfico.

## Telemetría (IE12)

- Prometheus scrapea los sidecars y los `/actuator/health` (no hay endpoint
  `/actuator/prometheus`: no se añadió micrometer-registry-prometheus).
- Grafana (Istio dashboards) y Kiali muestran tráfico, errores y latencia.
- Access logs JSON por stdout:
  `kubectl -n eft-demo logs deploy/bff -c istio-proxy --tail=20`.
- `istioctl dashboard kiali` / `grafana` / `prometheus` como alternativa al port-forward.

## Troubleshooting

| Síntoma | Causa / solución |
|---|---|
| 503 en el gateway | Service/pod sin endpoints, subset mal etiquetado o frontend escalado a 0 |
| `upstream connect error ... 8080` | El pod no escucha ese puerto o la NetworkPolicy bloquea el ingress del gateway |
| `RBAC: access denied` | La AuthorizationPolicy no cubre el origen; añade el namespace correcto |
| Probes fallan con mTLS STRICT | Falta `meshConfig.rewriteAppHTTPProbe=true`; reinstala Istio con ese flag |
| Access logs en texto | Istio se instaló sin `accessLogEncoding=JSON`; reaplica el `istioctl install` del script |
| Sin telemetría en Kiali | Prometheus no está listo: `kubectl -n istio-system get pods` |
| Canary sin efecto | `bff-v2` no tiene `app: bff` o el subset no coincide con `version: v2` |

Relación con la pauta: **IE10** gateway/VirtualService/DestinationRule y despliegue
declarativo, **IE8** mTLS + AuthorizationPolicy + outlier detection (resiliencia),
**IE12** Telemetry, access logs JSON, Prometheus/Grafana/Kiali.

