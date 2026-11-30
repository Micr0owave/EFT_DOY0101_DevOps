package cl.duoc.p360.orders.msg;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import java.util.concurrent.CompletableFuture;
import org.springframework.stereotype.Component;

/**
 * Publica EVENTOS de negocio a Kafka.
 * orders.events es la "fuente de verdad" que consumen report y audit.
 * La key es el orderId -> garantiza orden por pedido dentro de una particion.
 */
@Component
public class EventPublisher {

    private static final Logger log = LoggerFactory.getLogger(EventPublisher.class);

    public static final String TOPIC_ORDERS = "orders.events";
    public static final String TOPIC_AUDIT  = "audit.timeline";

    private final KafkaTemplate<String, Object> kafka;

    public EventPublisher(KafkaTemplate<String, Object> kafka) {
        this.kafka = kafka;
    }

    public void publishOrderEvent(String orderId, EventEnvelope envelope) {
        publishTo(TOPIC_ORDERS, orderId, envelope);
        publishTo(TOPIC_AUDIT, orderId, envelope);
    }
    private void publishTo(String topic, String key, EventEnvelope envelope) {
        try {
            CompletableFuture<SendResult<String, Object>> f = kafka.send(topic, key, envelope);
            f.whenComplete((res, ex) -> {
                if (ex != null) log.error("[Kafka] fallo enviando topic={} key={} type={}", topic, key, envelope.type(), ex);
                else log.info("[Kafka] ok topic={} key={} type={} offset={}", topic, key, envelope.type(),
                        res.getRecordMetadata().offset());
            });
        } catch (Exception ex) {
            log.error("[Kafka] error inmediato topic={} key={} type={}", topic, key, envelope.type(), ex);
        }
    }
}
