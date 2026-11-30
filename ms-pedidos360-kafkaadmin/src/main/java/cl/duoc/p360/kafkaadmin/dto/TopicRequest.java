package cl.duoc.p360.kafkaadmin.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;

public record TopicRequest(
        @NotBlank String name,
        @Min(1) @Max(50) int partitions,
        @Min(1) @Max(5) short replicationFactor,
        Map<String, String> config
) {}
