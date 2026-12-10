package com.example.enterprise;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static com.example.enterprise.Models.*;
@Service
public class ApplicationService {
    private final CustomerRepository repository;
    private final TenantCatalog catalog;
    private final ComponentPolicy componentPolicy;
    public ApplicationService(CustomerRepository repository, TenantCatalog catalog, ComponentPolicy componentPolicy) { this.repository=repository; this.catalog=catalog; this.componentPolicy=componentPolicy; }
    public Receipt create(Context ctx, ApplicationInput input) {
        var policy = catalog.policy(ctx.tenantId(), ctx.productId());
        if (input.lifeDesign()!=null && !"life".equals(ctx.productId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Life product design is not applicable");
        if (!policy.coverageOptions().contains(input.coverage()) || !Set.of("monthly","annual").contains(input.payment()) ||
            (policy.employerRequired() && (input.employer()==null || input.employer().isBlank())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product or tenant validation failed");
        componentPolicy.validate(ctx,input);
        String id = UUID.randomUUID().toString();
        // Demonstrates isolation and customer-list refresh; not a persistent insurance workflow.
        repository.add(ctx,new Customer(id,input.name().trim(),input.email()));
        return new Receipt(id);
    }
}
