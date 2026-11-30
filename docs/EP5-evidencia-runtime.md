# EP5 - Evidencia de verificacion runtime

Fecha: 2026-11-30 (ejecucion local)

## Infra Docker
- `p360-rabbitmq` Up/healthy (5672,15672)
- `p360-zookeeper` Up (2181)
- `p360-kafka` Up (9092)
- `p360-kafka-ui` Up (8090) -> HTTP 200
- RabbitMQ Management UI -> HTTP 200

## Servicios Spring Boot (perfil local)
Puertos en escucha: 8080 BFF, 8081 orders, 8082 catalog, 8083 notify, 8084 audit, 8085 report, 8086 mqadmin, 8087 kafkaadmin.

## Kafka admin
- `GET /api/kafka/topics` (directo 8087 y via BFF 8080): orders.events, audit.timeline, orders.events.DLT, audit.timeline.DLT.
- `GET /api/kafka/topics/orders.events`: 3 particiones, RF 1, cleanup.policy=delete, retention.ms=604800000.
- `GET /api/kafka/consumer-groups`: p360-audit Stable, p360-report Stable.
- CRUD topico demo via BFF: POST /api/kafka/topics -> 201; PUT config retention.ms=120000 -> 200; DELETE -> 204; GET -> 404 "Topico no encontrado".

## Flujo E2E Kafka
- POST /api/orders (8081) creo pedido CREADO (total 1000).
- Report KPI active-states paso a {"CREADO":1}.
- Audit events contiene OrderCreated con eventId/type/entityId/actor/correlationId/payloadJson.
- Consumer groups en Kafka muestran asignacion de 3 particiones y offsets consumidos.

## DLT / manejo de error
- Se publico payload invalido `bad-json` en `orders.events`.
- Report log: `[DLT] topic=orders.events ... causa=Listener failed` y `ErrorHandlingDeserializer` activo.
- `orders.events.DLT` recibio 1 mensaje (valor base64 del payload invalido).
- Pedido posterior se proceso correctamente: report KPI {"CREADO":2}. El consumidor siguio operativo.

## Fix aplicado durante verificacion
- `ms-pedidos360-kafkaadmin` requeria bean `AdminClient`; se agrego `KafkaAdminConfig`. Commit `a46875f`, pusheado a `origin/main`.
