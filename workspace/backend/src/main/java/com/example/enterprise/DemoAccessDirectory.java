// Input: Demo user identifier and fixture access definitions.
// Flow: Look up the configured demo user's tenant access and permissions.
// Output: Demo access entry or missing-user result.

package com.example.enterprise;

import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Demo identity/entitlement fixtures. Replace with the real identity provider integration. */
@Component
public final class DemoAccessDirectory {
    public record Entry(boolean allTenants, Set<String> tenants, List<String> permissions) {
        boolean allows(String tenant) {
            return allTenants || tenants.contains(tenant);
        }
    }

    private static final Map<String, Entry> USERS =
            Map.of(
                    "alice",
                            new Entry(
                                    true, Set.of(), List.of("customer:read", "application:create")),
                    "bob", new Entry(false, Set.of("beta"), List.of("customer:read")),
                    "carol", new Entry(false, Set.of("delta-12"), List.of("customer:read")));

    public Entry find(String user) {
        return user == null ? null : USERS.get(user);
    }
}
