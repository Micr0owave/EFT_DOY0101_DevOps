## Resumen
-

## Tipo de cambio
- [ ] Feature
- [ ] Fix
- [ ] Refactor
- [ ] CI/CD / Infra
- [ ] Documentacion

## Evidencia
- [ ] `mvn -B -ntp -f pom.xml test` OK
- [ ] Workflows YAML validos
- [ ] Escaneo de secretos limpio (sin secretos reales)
- [ ] Manifests K8s/Istio validos (si aplica)
- [ ] Smoke test / evidencia adjunta (si aplica)

## Riesgos y rollback
- Riesgo:
- Rollback:

## Checklist de seguridad
- [ ] Sin secretos/credenciales en el diff
- [ ] Sin cambios fuera de alcance
- [ ] Imagenes trazables por SHA
