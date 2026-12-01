# Pedidos360

Pedidos360 es un sistema de gestión de pedidos construido con una arquitectura de microservicios. El frontend está hecho en Angular 18 y se comunica con los servicios a través de un BFF en Spring Boot. Para mensajería usa RabbitMQ en comandos asíncronos y Kafka para eventos de dominio, auditoría y reportería.

## Qué incluye

- Frontend Angular 18 con autenticación MSAL y una vista de diagnóstico en `/diagnostico` para revisar el token y probar la conectividad de los servicios.
- BFF en Spring Boot que centraliza las rutas `/api/**` y aplica seguridad.
- Microservicios de catálogo, pedidos, notificaciones, auditoría, reportería, administración RabbitMQ y administración Kafka.
- Infraestructura local con Docker Compose para RabbitMQ, Kafka + Zookeeper y Kafka UI.

## Servicios y puertos

| Componente | Puerto | Rol |
|---|---:|---|
| frontend-pedidos360 | 4200 | Interfaz web |
| ms-pedidos360-bff | 8080 | API Gateway/BFF |
| ms-pedidos360-orders | 8081 | Pedidos y publicación de eventos |
| ms-pedidos360-catalog | 8082 | Catálogo y stock |
| ms-pedidos360-notify | 8083 | Notificaciones por RabbitMQ |
| ms-pedidos360-audit | 8084 | Auditoría desde Kafka |
| ms-pedidos360-report | 8085 | KPIs desde Kafka |
| ms-pedidos360-mqadmin | 8086 | Administración RabbitMQ |
| ms-pedidos360-kafkaadmin | 8087 | Administración Kafka |

## Levantar el proyecto en local

1. Levantar infraestructura:

```bash
docker compose -f infra/mq/compose.yml up -d
docker compose -f infra/kafka/compose.yml up -d
```

2. Levantar los microservicios con Maven. En Windows se puede usar el script:

```powershell
.\scripts\levantar-local.ps1
```

El perfil `local` desactiva la validación JWT para facilitar pruebas locales. Para un entorno con autenticación real se usa la configuración por defecto.

3. Levantar el frontend:

```bash
cd frontend-pedidos360
npm ci
npm start
```

## RabbitMQ (EP3)

RabbitMQ se usa para comandos y procesamiento asíncrono. El servicio `ms-pedidos360-notify` consume mensajes con ACK manual y maneja reintentos/DLQ. El servicio `ms-pedidos360-mqadmin` expone operaciones REST para administrar colas, exchanges y bindings.

Más detalle en [docs/EP3-rabbitmq.md](docs/EP3-rabbitmq.md).

## Kafka (EP5)

Kafka se usa para eventos de dominio y flujos de analítica/auditoría. La implementación incluye:

- Tópicos `orders.events`, `audit.timeline` y sus DLT (`*.DLT`).
- Productores y consumidores con DTO tipados.
- Manejo de errores con reintentos y publicación a DLT.
- Consumer groups `p360-audit` y `p360-report`.
- Microservicio `ms-pedidos360-kafkaadmin` para crear, listar, inspeccionar, modificar y eliminar tópicos/configuraciones, además de consultar consumer groups.
- Rutas expuestas por BFF bajo `/api/kafka/**` para administración.

Documentación de apoyo:

- [docs/EP5-kafka-checklist.md](docs/EP5-kafka-checklist.md)
- [docs/EP5-evidencia-runtime.md](docs/EP5-evidencia-runtime.md)

## Pruebas rápidas

Con los servicios levantados, se puede probar el flujo base:

```powershell
.\scripts\prueba_flujo.ps1
```

También existe la versión bash:

```bash
bash scripts/prueba-flujo.sh
```

Para Kafka, la evidencia de runtime y los comandos usados están en [docs/EP5-evidencia-runtime.md](docs/EP5-evidencia-runtime.md).

## Estructura relevante

```text
frontend-pedidos360/          Frontend Angular
infra/mq/                     Docker Compose RabbitMQ
infra/kafka/                  Docker Compose Kafka + Zookeeper + Kafka UI
ms-pedidos360-bff/            BFF y enrutamiento
ms-pedidos360-orders/         Pedidos y productor Kafka
ms-pedidos360-audit/          Consumidor Kafka de auditoría
ms-pedidos360-report/         Consumidor Kafka de reportería
ms-pedidos360-kafkaadmin/     Administración de Kafka
ms-pedidos360-mqadmin/        Administración de RabbitMQ
docs/                         Documentación y evidencias
```
