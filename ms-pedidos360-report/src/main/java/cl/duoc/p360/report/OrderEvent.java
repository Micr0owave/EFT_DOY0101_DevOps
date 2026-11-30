package cl.duoc.p360.report;

import java.util.Map;

/** DTO tipado del envelope Kafka consumido desde orders.events. */
public record OrderEvent(
        String type,
        String eventId,
        String timestamp,
        String traceId,
        String correlationId,
        String actor,
        Map<String, Object> payload
) {}
