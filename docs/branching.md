# Estrategia de ramas y trazabilidad

## Decisión: Git Flow

Se usa Git Flow con `main`, `develop`, ramas `feature/*`, `release/*` y `hotfix/*`. La decisión prioriza trazabilidad para la evaluación y separación entre integración y producción, no la máxima velocidad de entrega.

| Modelo | Ramas | Ventaja | Costo | Cuándo conviene |
|---|---|---|---|---|
| Git Flow | `main`, `develop`, `feature/*`, `release/*`, `hotfix/*` | Releases y hotfix aislados; `main` siempre estable; historial explícito para auditoría | Más pasos y merges que GitHub Flow | Entregas versionadas, equipos pequeños, necesidad de demostrar control de cambios |
| GitHub Flow | `main` + ramas cortas + PR | Simple, rápido, poco ceremony | No separa integración de producción ni tiene rama de release | SaaS con despliegue continuo y `main` siempre desplegable |
| Trunk-based | `main` + ramas de horas/días + feature flags | Menos merges, integración continua real | Exige CI rápido, feature flags, disciplina y cobertura alta | Equipos maduros con despliegue diario |

**Por qué Git Flow en EFT Demo:** el EFT exige evidenciar ramas, PR, revisión, checks y tags; además hay un entorno local, uno Kubernetes y un despliegue cloud que no se actualizan al mismo ritmo. `develop` concentra la integración, `main` queda como línea desplegable y `hotfix/*` permite corregir producción sin arrastrar trabajo en curso. Trunk-based sería técnicamente válido, pero el proyecto todavía no tiene la madurez de tests y el despliegue continuo automatizado que ese modelo exige.

## Ramas del repositorio

| Rama | Propósito | Nace de | Integra a | Protección |
|---|---|---|---|---|
| `main` | Línea estable/desplegable; solo merges de `release/*` o `hotfix/*` | — | — | PR + checks + revisión; tags `v*` |
| `develop` | Integración de features | `main` | `release/*` | PR + checks |
| `feature/<tema>` | Trabajo acotado | `develop` (excepción documentada: esta feature nació de `main`) | `develop` | PR + checks |
| `release/<x.y.z>` | Estabilización y versión | `develop` | `main` y `develop` | PR + checks; solo fixes |
| `hotfix/<tema>` | Corrección urgente en producción | `main` | `main` y `develop` | PR + checks; tag de parche |

### Estado real al preparar el EFT

- Remotos: `origin` = `Micr0owave/EFT_DOY0101_DevOps`, `upstream` = `Micr0owave/eft-demo`.
- `main`, `develop` y `feature/eft-devops-completo` existen en el repositorio local.
- La rama `feature/eft-devops-completo` se creó desde `main` para aislar el trabajo del EFT (CI, contenedores, Kubernetes, Istio, observabilidad y documentación). Es una excepción consciente a la regla "feature nace de develop"; al integrar se abre PR a `develop` y luego `develop` → `main`.
- Al cierre de este documento no hay commit de merge ni tag `v1.0.0` en el historial local: la integración y el tag son pasos pendientes de ejecutar y evidenciar en GitHub.
- No se registró una rama `hotfix/*` en el historial local. El procedimiento queda definido abajo; si el ajuste ocurre antes de integrar, se resuelve como commit `fix(...)` dentro de la feature.

## Convención de nombres

| Tipo | Patrón | Ejemplo |
|---|---|---|
| Feature | `feature/<slug-corto>` o `feature/<ticket>-<slug>` | `feature/eft-devops-completo` |
| Release | `release/<major>.<minor>.<patch>` | `release/1.0.0` |
| Hotfix | `hotfix/<slug-corto>` | `hotfix/healthcheck-timeout` |
| Documentación | `docs/<slug>` | `docs/pauta-eft` |

Reglas: minúsculas, guiones, sin espacios ni acentos; una rama = un objetivo; vida corta para features (días, no semanas); borrar la rama después del merge.

## Conventional Commits

Formato: `<tipo>(<alcance>): <descripción en imperativo>`.

| Tipo | Uso | Ejemplo |
|---|---|---|
| `feat` | Funcionalidad nueva | `feat(ci): agregar escaneo de secretos con Gitleaks` |
| `fix` | Corrección | `fix(orders): validar stock antes de aceptar` |
| `docs` | Documentación | `docs(branching): explicar Git Flow` |
| `test` | Pruebas | `test(notify): cubrir idempotencia` |
| `build` | Build, Docker, dependencias | `build(docker): usar runtime JRE Alpine` |
| `ci` | Pipeline | `ci: validar manifiestos con kubeconform` |
| `chore` | Mantenimiento | `chore: ignorar secretos de deploy` |
| `refactor` | Cambio sin alterar comportamiento | `refactor(bff): extraer cliente de auditoría` |

Un commit debe compilar y dejar el árbol coherente. No se mezclan refactors amplios con features. Los mensajes explican **qué** y **por qué**, no solo el archivo tocado.

## Flujo con pull request

1. Actualizar la base y crear la rama:

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/mi-cambio
```

2. Trabajar con commits pequeños y convencionales. Antes de subir:

```bash
mvn -B -ntp test
cd eft-demo-frontend && npm ci && npm run build
```

3. Subir y abrir PR:

```bash
git push -u origin feature/mi-cambio
gh pr create --base develop --title "feat(scope): resumen" --body "Qué cambia, cómo se probó y riesgos"
```

4. El PR debe cumplir:

- CI en verde (`build-test`, `security`, `docker-build`).
- Al menos una revisión humana; el autor no aprueba su propio PR.
- Descripción con evidencia de prueba (comando y resultado, no captura inventada).
- Sin secretos, binarios, `target/`, `node_modules/` ni archivos de entorno.
- Cambios de infraestructura acompañados de su documentación.

5. Merge con squash o merge commit según el caso. Para features se prefiere squash para mantener `develop` legible; para `release/*` y `hotfix/*` se usa merge commit para conservar la relación con `main`.

6. Release y tag:

```bash
git switch -c release/1.0.0 develop
# estabilizar, corregir solo defectos, actualizar CHANGELOG
git switch main
git merge --no-ff release/1.0.0
git tag -a v1.0.0 -m "EFT Demo EFT DevOps 1.0.0"
git push origin main --tags
git switch develop
git merge --no-ff release/1.0.0
git push origin develop
git branch -d release/1.0.0
```

7. Hotfix:

```bash
git switch main
git pull --ff-only origin main
git switch -c hotfix/healthcheck-timeout
# corregir + test
git commit -m "fix(k8s): ampliar timeout de readiness"
# PR a main, tag de parche y back-merge a develop
```

## Trazabilidad commit → imagen → despliegue

| Eslabón | Convención | Dónde se ve |
|---|---|---|
| Commit | SHA completo y mensaje convencional | `git log`, PR de GitHub |
| CI | Job asociado al SHA; artefactos de tests y cobertura | GitHub Actions, `surefire-reports`, JaCoCo |
| Imagen | Tag con el SHA corto o la versión; `BUILD_REVISION` como build arg | `.github/workflows/ci.yml`, Dockerfiles |
| Registro | Imagen publicada con tag inmutable y digest | Pendiente de configurar push en CD |
| Despliegue | Deployment con la imagen por digest/tag y anotación del commit | `deploy/k8s/`, historial de rollout |
| Verificación | `kubectl rollout status`, `kubectl describe pod`, logs | Clúster kind/EKS |

El CI actual construye imágenes `local/<servicio>:<sha>` sin publicarlas (`push: false`). Mientras no exista un registro y un workflow de CD, la trazabilidad llega hasta la imagen construida en el runner; no se debe afirmar que un tag está desplegado si no hay un rollout verificado.

## Feature y hotfix del EFT

**Feature EFT.** `feature/eft-devops-completo` agrupa los entregables: workflow de CI y seguridad, endurecimiento de Dockerfiles, manifiestos Kubernetes/Istio, observabilidad, documentación, guion y pauta. La rama se creó desde `main` y se integra por PR a `develop`; después se promueve `develop` → `main` y se etiqueta `v1.0.0`. La evidencia de creación está en el reflog local y en GitHub una vez publicado el PR.

**Hotfix EFT.** No hubo una rama `hotfix/*` en el historial local al preparar esta documentación. Si aparece un defecto en `main` después del despliegue, se abre `hotfix/<tema>` desde `main`, se corrige con test, se abre PR a `main`, se etiqueta el parche (`v1.0.1`) y se hace back-merge a `develop`. Si el defecto se detecta antes del merge, se corrige dentro de la feature con un commit `fix(...)`; abrir un hotfix en ese momento solo agregaría ceremony sin valor.

## Reglas que no se negocian

- Nadie hace push directo a `main` ni a `develop`.
- Un PR sin checks verdes no se mergea.
- Un tag no se mueve ni se reutiliza.
- Los secretos no se versionan; se inyectan por GitHub Secrets o Kubernetes Secrets.
- Una rama se elimina después del merge; el historial queda en el PR.


