package cl.duoc.p360.kafkaadmin.dto;

import java.util.Map;

public record TopicResponse(String name, int partitions, int replicationFactor, Map<String, String> config) {}
