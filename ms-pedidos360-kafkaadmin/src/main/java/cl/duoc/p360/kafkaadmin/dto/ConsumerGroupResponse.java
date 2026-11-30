package cl.duoc.p360.kafkaadmin.dto;

public record ConsumerGroupResponse(String groupId, String state, int members, String coordinator) {}
