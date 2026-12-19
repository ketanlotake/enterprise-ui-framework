package com.example.enterprise;

import java.io.IOException;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** Effective, build-validated rules generated from the TypeScript source of truth. */
@Component
public final class ConfigurationMetadata {
    public record Key(String tenant, String product) {}

    public record Field(
            String path,
            Set<String> options,
            String defaultValue,
            boolean required,
            boolean readOnly,
            Integer minLength,
            Integer maxLength,
            BigDecimal min,
            BigDecimal max,
            Integer precision) {}

    public record Policy(
            Set<String> coverageOptions,
            boolean employerRequired,
            List<Field> fields,
            Map<String, String> processDefinition,
            Map<String, Set<String>> flow) {
        /** Screens that a screen action may lead to, from the generated next-screen lists. */
        public Set<String> allowedNext(String screen, String action) {
            return flow.getOrDefault(screen + "." + action, Set.of());
        }
    }

    /** Persisted workflow stages, in order; the screen for each comes from the process. */
    public static final List<String> STAGES = List.of("registration", "confirmation", "completion");

    private final Map<Key, Policy> policies;

    public ConfigurationMetadata() throws IOException {
        var p = new Properties();
        try (var reader =
                new InputStreamReader(
                        new ClassPathResource("configuration.properties").getInputStream(),
                        StandardCharsets.UTF_8)) {
            p.load(reader);
        }
        if (!"v1".equals(required(p, "version")))
            throw new IllegalArgumentException("Unknown configuration version");
        var entries = new HashMap<Key, Policy>();
        int count = count(p, "scope.count");
        if (count == 0) throw new IllegalArgumentException("Empty scope configuration");
        for (int i = 0; i < count; i++) {
            String prefix = "scope." + i + ".";
            var key = new Key(required(p, prefix + "tenant"), required(p, prefix + "product"));
            Set<String> coverage = options(p, prefix + "coverage.");
            if (coverage.isEmpty()) throw new IllegalArgumentException("Missing coverage");
            var fields = new ArrayList<Field>();
            var seen = new HashSet<String>();
            int fieldCount = count(p, prefix + "field.count");
            for (int j = 0; j < fieldCount; j++) {
                String q = prefix + "field." + j + ".", path = required(p, q + "id");
                if (!seen.add(path))
                    throw new IllegalArgumentException("Duplicate field path: " + path);
                fields.add(
                        new Field(
                                path,
                                p.containsKey(q + "options.count")
                                        ? options(p, q + "options.")
                                        : null,
                                p.getProperty(q + "defaultValue"),
                                flag(p, q + "required"),
                                flag(p, q + "readOnly"),
                                integer(p, q + "minLength"),
                                integer(p, q + "maxLength"),
                                decimal(p, q + "min"),
                                decimal(p, q + "max"),
                                integer(p, q + "precision")));
            }
            var processDefinition = new LinkedHashMap<String, String>();
            for (String stage : STAGES)
                processDefinition.put(stage, required(p, prefix + "process." + stage));
            if (new HashSet<>(processDefinition.values()).size() != STAGES.size())
                throw new IllegalArgumentException("Duplicate process screen: " + key);
            // flow.<screen>.<ACTION>=A,B — allowed destinations of each process screen action.
            var flow = new LinkedHashMap<String, Set<String>>();
            String flowPrefix = prefix + "flow.";
            for (String name : p.stringPropertyNames())
                if (name.startsWith(flowPrefix))
                    flow.put(
                            name.substring(flowPrefix.length()),
                            Set.of(p.getProperty(name).split(",")));
            if (entries.putIfAbsent(
                            key,
                            new Policy(
                                    coverage,
                                    flag(p, prefix + "employerRequired"),
                                    List.copyOf(fields),
                                    Collections.unmodifiableMap(processDefinition),
                                    Map.copyOf(flow)))
                    != null) throw new IllegalArgumentException("Duplicate policy scope: " + key);
        }
        policies = Map.copyOf(entries);
    }

    private static String required(Properties p, String key) {
        String value = p.getProperty(key);
        if (value == null) throw new IllegalArgumentException("Missing configuration: " + key);
        return value;
    }

    private static int count(Properties p, String key) {
        int n = Integer.parseInt(required(p, key));
        if (n < 0) throw new IllegalArgumentException("Negative count: " + key);
        return n;
    }

    private static boolean flag(Properties p, String key) {
        String v = p.getProperty(key, "false");
        if (!v.equals("true") && !v.equals("false"))
            throw new IllegalArgumentException("Invalid flag: " + key);
        return Boolean.parseBoolean(v);
    }

    private static Integer integer(Properties p, String key) {
        return p.containsKey(key) ? Integer.valueOf(required(p, key)) : null;
    }

    private static BigDecimal decimal(Properties p, String key) {
        return p.containsKey(key) ? new BigDecimal(required(p, key)) : null;
    }

    private static Set<String> options(Properties p, String prefix) {
        var result = new HashSet<String>();
        int n = count(p, prefix + "count");
        for (int i = 0; i < n; i++)
            if (!result.add(required(p, prefix + i)))
                throw new IllegalArgumentException("Duplicate option: " + prefix);
        return Set.copyOf(result);
    }

    public boolean supports(String tenant, String product) {
        return policies.containsKey(new Key(tenant, product));
    }

    public Policy policy(String tenant, String product) {
        var value = policies.get(new Key(tenant, product));
        if (value == null) throw new IllegalArgumentException("Unknown tenant or product");
        return value;
    }

    public Collection<Policy> policies() {
        return policies.values();
    }
}
