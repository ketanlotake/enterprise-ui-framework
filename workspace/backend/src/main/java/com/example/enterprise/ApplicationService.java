// Input: Authorized context and validated application input.
// Flow: Apply tenant/component/product policy checks; persist through the customer repository.
// Output: Receipt for an accepted application or validation error.

package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ApplicationService {
    private final CustomerRepository repository;
    private final TenantCatalog catalog;
    private final ComponentPolicy componentPolicy;
    private final List<ProductPayloadRule> payloadRules;

    public ApplicationService(
            CustomerRepository repository,
            TenantCatalog catalog,
            ComponentPolicy componentPolicy,
            List<ProductPayloadRule> payloadRules) {
        this.repository = repository;
        this.catalog = catalog;
        this.componentPolicy = componentPolicy;
        this.payloadRules = List.copyOf(payloadRules);
    }

    public Receipt create(Context ctx, ApplicationInput input) {
        var policy = catalog.policy(ctx.tenantId(), ctx.productId());
        for (var rule : payloadRules)
            if (rule.isPresent(input) && !rule.productId().equals(ctx.productId()))
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, rule.payloadName() + " is not applicable");
        if (!policy.coverageOptions().contains(input.coverage())
                || !Set.of("monthly", "annual").contains(input.payment())
                || (policy.employerRequired()
                        && (input.employer() == null || input.employer().isBlank())))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Product or tenant validation failed");
        componentPolicy.validate(ctx, input);
        String id = UUID.randomUUID().toString();
        // Demonstrates isolation and customer-list refresh; not a persistent insurance workflow.
        repository.add(ctx, new Customer(id, input.name().trim(), input.email()));
        return new Receipt(id);
    }
}
