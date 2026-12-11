# Contribuir a EFT Demo

Este repositorio se evalúa por su trazabilidad. Un cambio sin rama, sin PR y sin evidencia de prueba no está terminado.

## Ramas

| Rama | Uso |
|---|---|
| `main` | Estable/desplegable. Solo merges de `release/*` o `hotfix/*` |
| `develop` | Integración de features |
| `feature/<slug>` | Trabajo acotado; nace de `develop` |
| `release/<x.y.z>` | Estabilización previa al tag |
| `hotfix/<slug>` | Corrección urgente; nace de `main` |

Nombres en minúsculas, con guiones, sin espacios ni acentos. Una rama = un objetivo. Se borra después del merge. Detalle en [docs/branching.md](docs/branching.md).

## Commits

Formato Conventional Commits:

```text
<tipo>(<alcance>): <descripción imperativa>
```

Tipos: `feat`, `fix`, `docs`, `test`, `build`, `ci`, `chore`, `refactor`.

Ejemplos:

```text
feat(ci): agregar escaneo de secretos con Gitleaks
fix(notify): confirmar duplicado sin reprocesar
docs(pauta): mapear IE10 a dashboards
```

Un commit debe compilar. No mezclar refactor amplio con feature. No incluir `target/`, `node_modules/`, `.env`, credenciales ni capturas temporales.

## Pull request

1. Actualizar la base y crear la rama:

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/mi-cambio
```

2. Antes de subir, ejecutar lo que corresponda:

```bash
mvn -B -ntp test
cd eft-demo-frontend && npm ci && npm run build
```

3. Abrir PR con:

```bash
gh pr create --base develop --title "feat(scope): resumen" \
  --body "Qué cambia. Cómo se probó (comando y resultado). Riesgos y rollback."
```

4. El PR debe incluir:

- Descripción del cambio y motivación.
- Evidencia de prueba real (comando, salida o ruta de artefacto).
- Impacto en configuración, secretos, manifiestos o pipeline.
- Plan de rollback si toca despliegue.

## Revisión

- Al menos una aprobación humana; el autor no aprueba su propio PR.
- Revisar lógica, seguridad, pruebas y consistencia con la arquitectura.
- No se mergea con checks rojos, conflictos sin resolver ni conversaciones abiertas.
- El merge a `develop` puede ser squash; `release/*` y `hotfix/*` usan merge commit para conservar la relación con `main`.

## Checks obligatorios

| Check | Qué valida |
|---|---|
| `build-test` | Compilación, tests y JaCoCo |
| `security` | Gitleaks, Trivy filesystem CRITICAL, Trivy config, kubeconform |
| `docker-build` | Build de las 9 imágenes |

Sonar es opcional: si no hay `SONAR_TOKEN`, se omite. No se debe declarar "calidad validada" sin una corrida real del quality gate.

## Pruebas

- Todo cambio de lógica de negocio deja al menos un test que falle si la lógica se rompe.
- Los tests van en `src/test/java` (backend) o `*.spec.ts` (frontend, cuando exista).
- No se testea con servicios externos reales si se puede aislar; los tests deben correr en CI sin credenciales.
- Si no se puede automatizar, documentar la prueba manual con comando y resultado en el PR.

## Seguridad

- No versionar secretos, tokens, `.env`, `*.pem`, `*.jks`, `*.p12` ni kubeconfig.
- Usar GitHub Secrets o Kubernetes Secrets; el ejemplo es `deploy/k8s/base/secret.example.yaml`.
- Gitleaks debe pasar; si un secreto se filtró, rotarlo y limpiar el historial, no solo borrar el archivo.
- Toda imagen nueva se escanea con Trivy; no se ignoran CRITICAL sin justificación escrita.
- Los contenedores corren non-root y con capacidades eliminadas. No agregar `privileged: true` ni montar el socket de Docker.

## Manifiestos y configuración

- Cambios en `deploy/k8s`, `deploy/istio`, `deploy/observability` o `deploy/aws` requieren validación (`kubectl kustomize`, `istioctl analyze` o `kubeconform`) y actualización de la documentación.
- No hardcodear IPs, cuentas AWS ni dominios; usar variables, ConfigMap o Secrets.
- Los tags de imagen deben ser inmutables (SHA o versión), no `latest` en producción.

## Definición de terminado

Un cambio está terminado cuando:

1. Compila y los tests pasan.
2. El PR tiene revisión aprobada y checks verdes.
3. La documentación afectada está actualizada (README, `docs/` o `docs/pauta.md`).
4. Hay evidencia real de la prueba o del despliegue, o se declara explícitamente qué quedó pendiente.
5. No introduce secretos ni archivos generados.
6. Si toca despliegue, existe rollback probado o documentado.

## Uso de IA

Se permite como apoyo de scaffolding, redacción y revisión, con declaración en [docs/uso-ia.md](docs/uso-ia.md). El autor debe poder explicar y defender cada cambio; no se acepta código o documentación que no comprenda.

