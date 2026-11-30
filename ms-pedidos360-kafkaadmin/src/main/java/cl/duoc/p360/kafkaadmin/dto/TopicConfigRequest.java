package cl.duoc.p360.kafkaadmin.dto;

import jakarta.validation.constraints.NotEmpty;
import java.util.Map;

public record TopicConfigRequest(@NotEmpty Map<String, String> config) {}
