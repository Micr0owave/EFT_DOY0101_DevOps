package cl.duoc.p360.kafkaadmin.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "p360.kafkaadmin")
public record AdminProperties(int adminTimeoutMs) {
    public AdminProperties {
        if (adminTimeoutMs <= 0) adminTimeoutMs = 8000;
    }
}
