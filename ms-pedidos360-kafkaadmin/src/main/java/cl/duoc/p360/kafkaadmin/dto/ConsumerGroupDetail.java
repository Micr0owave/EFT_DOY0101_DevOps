package cl.duoc.p360.kafkaadmin.dto;

public record ConsumerGroupDetail(String groupId, String state, int members, String coordinator, java.util.List<Member> membersDetail) {
    public record Member(String memberId, String clientId, String host, java.util.List<String> assignments) {}
}
