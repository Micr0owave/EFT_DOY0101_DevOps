package cl.duoc.eft;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class DemoController {
    @GetMapping("/ping")
    public String ping() { return "pong"; }
    
    @GetMapping("/info")
    public Info info() { return new Info("EFT Demo Service", "1.0.0"); }
    
    record Info(String name, String version) {}
}