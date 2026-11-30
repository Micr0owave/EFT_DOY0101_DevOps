package cl.duoc.p360.kafkaadmin.service;

import cl.duoc.p360.kafkaadmin.config.AdminProperties;
import cl.duoc.p360.kafkaadmin.dto.*;
import cl.duoc.p360.kafkaadmin.exception.InvalidRequestException;
import cl.duoc.p360.kafkaadmin.exception.ResourceNotFoundException;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.apache.kafka.clients.admin.*;
import org.apache.kafka.clients.consumer.OffsetAndMetadata;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.config.ConfigResource;
import org.apache.kafka.common.errors.UnknownTopicOrPartitionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class KafkaAdminService {
    private static final Logger log = LoggerFactory.getLogger(KafkaAdminService.class);
    private final AdminClient admin;
    private final int timeoutMs;

    public KafkaAdminService(AdminClient admin, AdminProperties props) {
        this.admin = admin;
        this.timeoutMs = props.adminTimeoutMs();
    }

    public List<String> listTopics() throws Exception {
        return new ArrayList<>(admin.listTopics(new ListTopicsOptions().timeoutMs(timeoutMs)).names().get(timeoutMs, TimeUnit.MILLISECONDS));
    }

    public TopicResponse createTopic(TopicRequest req) throws Exception {
        if (req.name().startsWith("_")) throw new InvalidRequestException("Topicos internos no permitidos");
        NewTopic t = new NewTopic(req.name(), req.partitions(), req.replicationFactor());
        if (req.config() != null && !req.config().isEmpty()) t.configs(req.config());
        try {
            admin.createTopics(List.of(t)).all().get(timeoutMs, TimeUnit.MILLISECONDS);
            log.info("Topico creado: {}", req.name());
        } catch (Exception e) {
            if (root(e) instanceof org.apache.kafka.common.errors.TopicExistsException)
                throw new InvalidRequestException("El topico ya existe: " + req.name());
            throw e;
        }
        return describeTopic(req.name());
    }

    public TopicResponse describeTopic(String name) throws Exception {
        try {
            TopicDescription d = admin.describeTopics(List.of(name)).allTopicNames().get(timeoutMs, TimeUnit.MILLISECONDS).get(name);
            if (d == null) throw new ResourceNotFoundException("Topico no encontrado: " + name);
            int rf = d.partitions().isEmpty() ? 0 : d.partitions().get(0).replicas().size();
            Map<String, String> cfg = describeTopicConfig(name);
            return new TopicResponse(name, d.partitions().size(), rf, cfg);
        } catch (Exception e) {
            if (root(e) instanceof UnknownTopicOrPartitionException) throw new ResourceNotFoundException("Topico no encontrado: " + name);
            throw e;
        }
    }

    public Map<String, String> describeTopicConfig(String name) throws Exception {
        ConfigResource r = new ConfigResource(ConfigResource.Type.TOPIC, name);
        Config cfg = admin.describeConfigs(List.of(r)).all().get(timeoutMs, TimeUnit.MILLISECONDS).get(r);
        Map<String, String> out = new LinkedHashMap<>();
        if (cfg == null) return out;
        for (ConfigEntry e : cfg.entries()) if (!e.isDefault() && e.value() != null) out.put(e.name(), e.value());
        return out;
    }

    public TopicResponse alterTopicConfig(String name, Map<String, String> config) throws Exception {
        describeTopic(name); // 404 si no existe
        ConfigResource r = new ConfigResource(ConfigResource.Type.TOPIC, name);
        Collection<AlterConfigOp> ops = new ArrayList<>();
        config.forEach((k, v) -> ops.add(new AlterConfigOp(new ConfigEntry(k, v), AlterConfigOp.OpType.SET)));
        admin.incrementalAlterConfigs(Map.of(r, ops)).all().get(timeoutMs, TimeUnit.MILLISECONDS);
        log.info("Config alterada en topico {}: {}", name, config.keySet());
        return describeTopic(name);
    }

    public void deleteTopic(String name) throws Exception {
        describeTopic(name);
        admin.deleteTopics(List.of(name)).all().get(timeoutMs, TimeUnit.MILLISECONDS);
        log.info("Topico eliminado: {}", name);
    }

    public List<ConsumerGroupResponse> listConsumerGroups() throws Exception {
        Collection<ConsumerGroupListing> groups = admin.listConsumerGroups(new ListConsumerGroupsOptions().timeoutMs(timeoutMs))
                .all().get(timeoutMs, TimeUnit.MILLISECONDS);
        if (groups.isEmpty()) return List.of();
        List<String> ids = groups.stream().map(ConsumerGroupListing::groupId).toList();
        Map<String, ConsumerGroupDescription> desc = admin.describeConsumerGroups(ids).all().get(timeoutMs, TimeUnit.MILLISECONDS);
        List<ConsumerGroupResponse> out = new ArrayList<>();
        for (String id : ids) {
            ConsumerGroupDescription d = desc.get(id);
            String coord = d.coordinator() == null ? "" : d.coordinator().host() + ":" + d.coordinator().port();
            out.add(new ConsumerGroupResponse(id, String.valueOf(d.state()), d.members().size(), coord));
        }
        return out;
    }

    public ConsumerGroupDetail describeConsumerGroup(String groupId) throws Exception {
        try {
            ConsumerGroupDescription d = admin.describeConsumerGroups(List.of(groupId)).all().get(timeoutMs, TimeUnit.MILLISECONDS).get(groupId);
            if (d == null) throw new ResourceNotFoundException("Consumer group no encontrado: " + groupId);
            String coord = d.coordinator() == null ? "" : d.coordinator().host() + ":" + d.coordinator().port();
            List<ConsumerGroupDetail.Member> members = d.members().stream().map(m -> new ConsumerGroupDetail.Member(
                    m.consumerId(), m.clientId(), m.host(),
                    m.assignment().topicPartitions().stream().map(tp -> tp.topic() + "-" + tp.partition()).sorted().toList()
            )).toList();
            return new ConsumerGroupDetail(groupId, String.valueOf(d.state()), d.members().size(), coord, members);
        } catch (Exception e) {
            throw e;
        }
    }

    private Throwable root(Throwable t) { while (t.getCause() != null) t = t.getCause(); return t; }
}
