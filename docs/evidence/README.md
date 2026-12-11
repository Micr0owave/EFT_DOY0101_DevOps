# Índice de evidencias

Solo se indexan evidencias reales. Una captura, log o salida de comando se agrega cuando existe y se puede reproducir; no se crean archivos de relleno ni se describen resultados que no se hayan obtenido.

## Convención

- Ruta: `docs/evidence/<area>/<fecha>-<descripcion>.<ext>`.
- Fecha en formato `YYYY-MM-DD`.
- Capturas en PNG; logs y salidas en TXT o MD; artefactos pesados fuera del repo.
- Cada evidencia debe indicar: comando, entorno (local/kind/EKS/CI), fecha, resultado y enlace desde `docs/pauta.md`.
- No incluir secretos, tokens, IPs públicas, correos ni datos personales. Redactar o recortar.

## Evidencias disponibles

| Evidencia | Ruta | Estado | Origen |
|---|---|---|---|
| Flujo Kafka end-to-end, consumer groups y DLT | [docs/EP5-evidencia-runtime.md](../EP5-evidencia-runtime.md) | Real, 2026-11-30 | Ejecución local documentada |
| RabbitMQ, DLQ, reintentos e idempotencia | [docs/EP3-rabbitmq.md](../EP3-rabbitmq.md) | Documentado con comandos; captura pendiente | Implementación + pruebas manuales |
| Guion y preguntas de presentación | [docs/presentation/guion.md](../presentation/guion.md), [docs/presentation/preguntas.md](../presentation/preguntas.md) | Preparado | Documentación |
| Pauta y brechas | [docs/pauta.md](../pauta.md) | Actualizado | Documentación |

## Evidencias pendientes de ejecutar/capturar

| Evidencia | Ruta prevista | Cómo se obtiene | Estado |
|---|---|---|---|
| Corrida de CI (jobs y gates) | `docs/evidence/ci/` | Captura o log de GitHub Actions; artefactos surefire/JaCoCo | Pendiente |
| Tests y cobertura local | `docs/evidence/ci/` | `mvn -B -ntp test` y reporte JaCoCo | Pendiente |
| Gitleaks/Trivy | `docs/evidence/security/` | Salida del job `security` | Pendiente |
| Build de imágenes | `docs/evidence/docker/` | `docker images` o log del job `docker-build` | Pendiente |
| Despliegue kind | `docs/evidence/kind/` | `kubectl get pods`, `kubectl get hpa,pdb`, `istioctl analyze` | Pendiente |
| Istio/mTLS/AuthorizationPolicy | `docs/evidence/istio/` | `istioctl proxy-config`, `kubectl get peerauthentication,authorizationpolicy -A` | Pendiente |
| Kiali/Grafana/Prometheus | `docs/evidence/observability/` | Captura de topología, dashboard o consulta | Pendiente |
| CloudWatch | `docs/evidence/cloudwatch/` | Log group/métrica del clúster EKS | Pendiente |
| Auditoría funcional | `docs/evidence/audit/` | `scripts/audit.sh` y consulta a `audit.timeline` | Pendiente |
| Rollback | `docs/evidence/rollback/` | `kubectl rollout undo` + `rollout status` | Pendiente |

## Plantilla de ficha

```markdown
### <título>

- Fecha:
- Entorno: local | kind | EKS | GitHub Actions
- Comando:
- Resultado:
- Archivo: `docs/evidence/<area>/<archivo>`
- Indicador: IE<n>
- Observaciones:
```

## Reglas

1. Si no se ejecutó, no se agrega a "disponibles"; queda en "pendientes".
2. Una captura sin comando reproducible no es evidencia suficiente.
3. Un resultado de CI se referencia por URL de la corrida y por el SHA, no por una captura aislada.
4. Si una evidencia se invalida por un cambio posterior, se marca como obsoleta; no se borra sin dejar rastro.
