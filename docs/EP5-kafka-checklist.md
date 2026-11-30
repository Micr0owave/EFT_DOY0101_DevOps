# EP5 DSY1107 - Checklist de entrega

## Lo implementado (Kafka)
- `ms-pedidos360-kafkaadmin` (8087): Admin REST Kafka
  - `GET/POST/GET/PUT config/DELETE /api/kafka/topics`
  - `GET /api/kafka/consumer-groups`, `GET /api/kafka/consumer-groups/{id}`
- Productor: `ms-pedidos360-orders` publica `EventEnvelope` DTO a `orders.events` y `audit.timeline` (key=orderId), acks=all, idempotencia, retries.
- Consumidores tipados: `OrderEvent` en audit/report, `@KafkaListener`, validacion payload, headers key/offset.
- Error handling: `DefaultErrorHandler` + `FixedBackOff(1s,3)` + `DeadLetterPublishingRecoverer` a `<topic>.DLT`, logging.
- Kafka compose: Zookeeper + Kafka + kafka-init + Kafka UI; topicos con particiones/retencion/cleanup policy/DLT.
- BFF enruta `/api/kafka/**` a kafkaadmin (ADMIN).

## Levantar local (Windows PowerShell)
```powershell
# Infra
docker compose -f infra/mq/compose.yml up -d
docker compose -f infra/kafka/compose.yml up -d
# Esperar ~40s a Kafka

# Servicios (terminales separadas, perfil local sin Azure AD)
$env:SPRING_PROFILES_ACTIVE='local'
cd ms-pedidos360-catalog; mvn spring-boot:run
cd ms-pedidos360-orders;  mvn spring-boot:run
cd ms-pedidos360-notify;  mvn spring-boot:run
cd ms-pedidos360-audit;   mvn spring-boot:run
cd ms-pedidos360-report;  mvn spring-boot:run
cd ms-pedidos360-mqadmin; mvn spring-boot:run
cd ms-pedidos360-kafkaadmin; mvn spring-boot:run
cd ms-pedidos360-bff;     mvn spring-boot:run
```

## Evidencia sugerida para pauta
- Kafka UI http://localhost:8090: topicos, particiones, replicas, configs (retention/cleanup), consumer groups.
- Crear pedido por BFF/orders y mostrar evento en `orders.events`/`audit.timeline`.
- `GET /api/kafka/topics` y `GET /api/kafka/consumer-groups` (admin Kafka).
- Timeline auditoria `/api/audit/timeline/{orderId}` y KPIs `/api/report/kpi/*`.
- Probar payload invalido/DLT: publicar mensaje malo y ver `.DLT` + logs de reintento.
- RabbitMQ Management UI: colas/DLQ siguen funcionando.

## Compilacion verificada
Con Java 21 + Maven, `mvn -DskipTests package` OK en kafkaadmin, orders, audit, report, bff, notify, mqadmin, catalog.
