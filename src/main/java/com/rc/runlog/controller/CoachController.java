package com.rc.runlog.controller;

import java.util.*;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.security.Principal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

@RestController
public class CoachController {
    public record Metrics(double distance, double seconds, double targetSecondsPerKm,
                          double goalKm, double recentSecondsPerKm, double upcomingRiseMetres) {}
    private final Map<String,Long> last = new ConcurrentHashMap<>();
    @PostMapping("/coach")
    public synchronized Map<String,String> advise(Principal user, @RequestBody Metrics metrics) {
        String key = System.getenv("OPENAI_API_KEY");
        long now = System.currentTimeMillis();
        if (key != null && !key.isBlank() && now-last.getOrDefault(user.getName(),0L)>25000) {
            last.put(user.getName(),now);
            try {
                var factory = new SimpleClientHttpRequestFactory();
                factory.setConnectTimeout(Duration.ofSeconds(3));
                factory.setReadTimeout(Duration.ofSeconds(6));
                var result = RestClient.builder().requestFactory(factory).build().post()
                    .uri("https://api.openai.com/v1/responses")
                    .headers(h -> h.setBearerAuth(key))
                    .body(Map.of("model",System.getenv().getOrDefault("COACH_MODEL","gpt-4.1-mini"),
                        "store",false,"instructions","Give one concise running cue under 20 words. Compare average pace to goal. Prioritize easy effort on climbs. Zero history means unknown. No medical advice.",
                        "input",metrics.toString())).retrieve().body(Map.class);
                for(Object item:(List<?>)result.get("output"))
                    if(item instanceof Map<?,?> message && message.get("content") instanceof List<?> parts)
                        for(Object part:parts)
                            if(part instanceof Map<?,?> p && p.get("text") instanceof String cue)
                                return Map.of("cue",cue);
            } catch(Exception ignored) { /* Local coaching remains available. */ }
        }
        return Map.of();
    }
}
