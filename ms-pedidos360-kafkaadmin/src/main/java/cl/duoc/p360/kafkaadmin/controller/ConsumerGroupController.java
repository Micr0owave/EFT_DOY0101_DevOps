package cl.duoc.p360.kafkaadmin.controller;

import cl.duoc.p360.kafkaadmin.dto.ConsumerGroupDetail;
import cl.duoc.p360.kafkaadmin.dto.ConsumerGroupResponse;
import cl.duoc.p360.kafkaadmin.service.KafkaAdminService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/kafka/consumer-groups")
public class ConsumerGroupController {
    private final KafkaAdminService svc;
    public ConsumerGroupController(KafkaAdminService svc) { this.svc = svc; }

    @GetMapping
    public List<ConsumerGroupResponse> list() throws Exception { return svc.listConsumerGroups(); }

    @GetMapping("/{groupId}")
    public ConsumerGroupDetail get(@PathVariable String groupId) throws Exception { return svc.describeConsumerGroup(groupId); }
}
