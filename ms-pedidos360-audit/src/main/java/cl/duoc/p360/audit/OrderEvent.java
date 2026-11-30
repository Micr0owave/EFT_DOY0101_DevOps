package cl.duoc.p360.audit;

import java.util.Map;

/** DTO tipado del envelope Kafka (orders.events / audit.timeline). */
public record OrderEvent(
        String type,
        String eventId,
        String timestamp,
        String traceId,
        String correlationId,
        String actor,
        Map<String, Object> payload
) {}
