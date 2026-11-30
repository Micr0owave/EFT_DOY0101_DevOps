package cl.duoc.p360.audit;

import org.apache.kafka.common.TopicPartition;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

/**
 * Manejo de errores Kafka: reintentos acotados y DLT.
 * ponytail: ceiling - reintentos fijos en memoria, sin backoff exponencial ni clasificacion por excepcion;
 * upgrade: DefaultErrorHandler con clasificacion + exponential backoff si el volumen lo exige.
 */
@Configuration
class KafkaErrorConfig {
    private static final Logger log = LoggerFactory.getLogger(KafkaErrorConfig.class);

    @Bean
    CommonErrorHandler kafkaErrorHandler(KafkaTemplate<Object, Object> template) {
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template,
                (rec, ex) -> {
                    log.error("[DLT] topic={} key={} offset={} causa={}", rec.topic(), rec.key(), rec.offset(), ex.getMessage());
                    return new TopicPartition(rec.topic() + ".DLT", rec.partition());
                });
        DefaultErrorHandler h = new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 3));
        h.setCommitRecovered(true);
        return h;
    }
}
