package cl.duoc.eft;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(DemoController.class)
class DemoControllerTest {
    @Autowired MockMvc mvc;
    
    @Test void ping() throws Exception {
        mvc.perform(get("/api/ping")).andExpect(status().isOk()).andExpect(content().string("pong"));
    }
    @Test void info() throws Exception {
        mvc.perform(get("/api/info")).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("EFT Demo Service"));
    }
}