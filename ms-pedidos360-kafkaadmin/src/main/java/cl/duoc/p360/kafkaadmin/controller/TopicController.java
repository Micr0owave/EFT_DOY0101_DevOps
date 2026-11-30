package cl.duoc.p360.kafkaadmin.controller;

import cl.duoc.p360.kafkaadmin.dto.*;
import cl.duoc.p360.kafkaadmin.service.KafkaAdminService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/kafka/topics")
public class TopicController {
    private final KafkaAdminService svc;
    public TopicController(KafkaAdminService svc) { this.svc = svc; }

    @GetMapping
    public List<String> list() throws Exception { return svc.listTopics(); }

    @PostMapping
    public ResponseEntity<TopicResponse> create(@Valid @RequestBody TopicRequest req) throws Exception {
        TopicResponse created = svc.createTopic(req);
        return ResponseEntity.created(URI.create("/api/kafka/topics/" + created.name())).body(created);
    }

    @GetMapping("/{name}")
    public TopicResponse get(@PathVariable String name) throws Exception { return svc.describeTopic(name); }

    @PutMapping("/{name}/config")
    public TopicResponse alterConfig(@PathVariable String name, @Valid @RequestBody TopicConfigRequest req) throws Exception {
        return svc.alterTopicConfig(name, req.config());
    }

    @DeleteMapping("/{name}")
    public ResponseEntity<Void> delete(@PathVariable String name) throws Exception {
        svc.deleteTopic(name);
        return ResponseEntity.noContent().build();
    }
}
