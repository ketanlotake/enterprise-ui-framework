// Input: Compiled configuration metadata and tenant/product identifiers.
// Flow: Delegate scope support and policy lookup to metadata; expose policy fields.
// Output: Scope support decision and effective policy.

package com.example.enterprise;

import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public final class TenantCatalog {
    public record Policy(Set<String> coverageOptions, boolean employerRequired) {}

    private final ConfigurationMetadata metadata;

    public TenantCatalog(ConfigurationMetadata metadata) {
        this.metadata = metadata;
    }

    public boolean supports(String tenant, String product) {
        return metadata.supports(tenant, product);
    }

    public Policy policy(String tenant, String product) {
        var p = metadata.policy(tenant, product);
        return new Policy(p.coverageOptions(), p.employerRequired());
    }
}
