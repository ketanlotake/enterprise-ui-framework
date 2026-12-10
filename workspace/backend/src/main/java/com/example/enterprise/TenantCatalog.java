package com.example.enterprise;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
@Component
public final class TenantCatalog {
    public record Policy(Set<String> coverageOptions, boolean employerRequired) {}
    private record Key(String tenant, String product) {}
    private final Map<Key, Policy> policies;
    public TenantCatalog(ObjectMapper mapper) throws IOException {
        try (var stream = new ClassPathResource("tenant-catalog.json").getInputStream()) {
            JsonNode catalog = mapper.readTree(stream), tenants = catalog.path("tenants"), products = catalog.path("products");
            if (!tenants.isObject() || !products.isObject()) throw new IllegalArgumentException("Invalid tenant catalogue");
            var resolved = new HashMap<Key, Policy>();
            for (var names = tenants.fieldNames(); names.hasNext();) {
                String tenant = names.next(); var path = new ArrayList<JsonNode>(); var seen = new HashSet<String>();
                for (String id = tenant; id != null;) {
                    if (!seen.add(id) || !tenants.has(id)) throw new IllegalArgumentException("Invalid tenant hierarchy");
                    JsonNode node = tenants.get(id); path.addFirst(node); id = node.has("parentId") ? node.get("parentId").asText() : null;
                }
                for (var names2 = products.fieldNames(); names2.hasNext();) {
                    String product = names2.next(); Set<String> base = options(products.get(product).path("coverageOptions"));
                    Set<String> coverage = base; boolean employer = false;
                    for (JsonNode node : path) {
                        for (JsonNode patch : List.of(node.path("settings"), node.path("products").path(product))) {
                            if (patch.has("coverageOptions")) coverage = options(patch.get("coverageOptions"));
                            employer |= patch.path("employerRequired").asBoolean(false);
                        }
                    }
                    if (!base.containsAll(coverage)) throw new IllegalArgumentException("Incompatible coverage options");
                    resolved.put(new Key(tenant, product), new Policy(coverage, employer));
                }
            }
            policies = Map.copyOf(resolved);
        }
    }
    private static Set<String> options(JsonNode array) {
        var values = new HashSet<String>();
        if (!array.isArray() || array.isEmpty()) throw new IllegalArgumentException("Missing coverage options");
        for (JsonNode v : array) if (!v.isTextual() || !values.add(v.asText())) throw new IllegalArgumentException("Invalid coverage option");
        return Set.copyOf(values);
    }
    public boolean supports(String tenant, String product) { return policies.containsKey(new Key(tenant, product)); }
    public Policy policy(String tenant, String product) {
        Policy value = policies.get(new Key(tenant, product));
        if (value == null) throw new IllegalArgumentException("Unknown tenant or product"); return value;
    }
}
