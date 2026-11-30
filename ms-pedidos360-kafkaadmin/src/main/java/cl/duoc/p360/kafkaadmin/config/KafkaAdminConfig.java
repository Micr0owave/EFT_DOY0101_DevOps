package cl.duoc.p360.kafkaadmin.config;

import java.util.Map;
import org.apache.kafka.clients.admin.AdminClient;
import org.springframework.boot.autoconfigure.kafka.KafkaProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class KafkaAdminConfig {
    @Bean(destroyMethod = "close")
    AdminClient kafkaAdminClient(KafkaProperties props) {
        Map<String, Object> cfg = props.buildAdminProperties(null);
        return AdminClient.create(cfg);
    }
}
