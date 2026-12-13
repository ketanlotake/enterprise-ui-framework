// Input: Generated configuration metadata, authorized context and application input.
// Flow: Prepare field accessors; read configured fields and enforce applicable validation.
// Output: Successful validation or rejection of invalid field values.

package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.lang.reflect.Method;
import java.lang.reflect.RecordComponent;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public final class ComponentPolicy {
    private final ConfigurationMetadata metadata;
    private final Map<String, List<Method>> accessors;

    public ComponentPolicy(ConfigurationMetadata metadata) {
        this.metadata = metadata;
        var paths = new HashMap<String, List<Method>>();
        for (var policy : metadata.policies())
            for (var field : policy.fields())
                paths.computeIfAbsent(field.path(), ComponentPolicy::resolvePath);
        accessors = Map.copyOf(paths);
    }

    /** Compile permitted DTO record access paths once, fail startup on an invalid field path. */
    private static List<Method> resolvePath(String path) {
        Class<?> type = ApplicationInput.class;
        var methods = new ArrayList<Method>();
        for (String part : path.split("\\.")) {
            if (!type.isRecord())
                throw new IllegalArgumentException("Invalid configured field: " + path);
            RecordComponent field =
                    Arrays.stream(type.getRecordComponents())
                            .filter(c -> c.getName().equals(part))
                            .findFirst()
                            .orElseThrow(
                                    () ->
                                            new IllegalArgumentException(
                                                    "Unknown configured field: " + path));
            methods.add(field.getAccessor());
            type = field.getType();
        }
        if (type != String.class)
            throw new IllegalArgumentException("Non-string configured field: " + path);
        return List.copyOf(methods);
    }

    private String read(ApplicationInput input, String path) {
        Object value = input;
        try {
            for (Method method : accessors.get(path)) {
                if (value == null) return "";
                value = method.invoke(value);
            }
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException("Cannot access configured field", ex);
        }
        return value == null ? "" : (String) value;
    }

    public void validate(Context ctx, ApplicationInput input) {
        for (var c : metadata.policy(ctx.tenantId(), ctx.productId()).fields()) {
            String str = read(input, c.path());
            boolean invalid;
            if (str.isEmpty())
                invalid = c.required() || c.readOnly() && !str.equals(c.defaultValue());
            else {
                invalid =
                        c.options() != null && !c.options().contains(str)
                                || c.readOnly() && !str.equals(c.defaultValue())
                                || c.minLength() != null && str.length() < c.minLength()
                                || c.maxLength() != null && str.length() > c.maxLength();
                if (c.min() != null || c.max() != null || c.precision() != null) {
                    try {
                        var n = new BigDecimal(str);
                        if (c.min() != null) invalid |= n.compareTo(c.min()) < 0;
                        if (c.max() != null) invalid |= n.compareTo(c.max()) > 0;
                        if (c.precision() != null)
                            invalid |= !str.matches("\\d+(\\.\\d+)?") || n.scale() > c.precision();
                    } catch (NumberFormatException ex) {
                        invalid = true;
                    }
                }
            }
            if (invalid)
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Configured field constraint failed: " + c.path());
        }
    }
}
