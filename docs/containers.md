# Contenedores - EFT Demo

## Matriz de imagenes

| Servicio | Contexto | Dockerfile | Puerto | Base runtime |
|---|---|---|---:|---|
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8080 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8081 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8082 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8083 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8084 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8085 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8086 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-service | `eft-demo-service` | `eft-demo-service/Dockerfile` | 8087 | `eclipse-temurin:21-jre-alpine` |
| eft-demo-frontend | `eft-demo-frontend` | `eft-demo-frontend/Dockerfile` | 8080 | `nginx:1.27-alpine` |

## Decisiones

- **Multi-stage**: Java compila con `maven:3.9-eclipse-temurin-21` y ejecuta en JRE alpine. Frontend compila con `node:20-alpine` y sirve con nginx.
- **Cache Maven**: `RUN --mount=type=cache,target=/root/.m2` (BuildKit/buildx).
- **Usuario no root**: `app` (Java) y `nginx` (frontend).
- **Labels OCI**: `source`, `revision`, `version` via build args.
- **JAVA_OPTS**: configurable en runtime (`ENTRYPOINT` usa `sh -c`).
- **Healthcheck**: Java apunta a `/actuator/health` (Actuator ya presente); frontend a `/`.
- **Frontend puerto 8080**: nginx escucha en 8080 para compatibilidad con K8s `containerPort: 8080` y ejecucion no root.
- **.dockerignore**: raiz + por servicio para no enviar `target/`, `node_modules/`, `docs/`, `deploy/`, `.git`.

## Build local

```bash
# Java (ejemplo)
docker build -t eft-demo-service:local -f eft-demo-service/Dockerfile eft-demo-service

# Frontend
docker build -t eft-demo-frontend:local -f eft-demo-frontend/Dockerfile eft-demo-frontend

# Todos (PowerShell)
$services='eft-demo-service','eft-demo-service','eft-demo-service','eft-demo-service','eft-demo-service','eft-demo-service','eft-demo-service','eft-demo-service'
foreach($s in $services){ docker build -t "local/$s:dev" -f "$s/Dockerfile" $s }
docker build -t local/frontend:dev -f eft-demo-frontend/Dockerfile eft-demo-frontend
```

## Ejecutar local (ejemplo)

```bash
docker run --rm -p 8081:8081 -e SPRING_PROFILES_ACTIVE=local local/eft-demo-service:dev
docker run --rm -p 8080:8080 local/frontend:dev
```

## Nota

Los Dockerfiles construyen el JAR dentro de la imagen (no dependen de `target/` local), lo que hace el build reproducible en CI.

