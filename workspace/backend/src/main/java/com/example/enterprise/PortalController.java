package com.example.enterprise;

import static com.example.enterprise.Models.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/{tenant}/{product}")
public class PortalController {
    private final AccessService access;
    private final CustomerRepository customers;
    private final ApplicationService applications;

    public PortalController(
            AccessService access, CustomerRepository customers, ApplicationService applications) {
        this.access = access;
        this.customers = customers;
        this.applications = applications;
    }

    @GetMapping("/context")
    public Context context(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user) {
        return access.authorize(secret, user, tenant, product, null);
    }

    @GetMapping("/customers")
    public List<Customer> customers(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user) {
        return customers.list(access.authorize(secret, user, tenant, product, "customer:read"));
    }

    public record SearchRequest(
            @NotNull @Size(max = 200) String query,
            @Min(0) @Max(100000) int offset,
            @Min(1) @Max(50) int limit) {}

    /** A read operation using a body so names/email search terms do not enter URL access logs. */
    @PostMapping("/customer-search")
    public CustomerRepository.CustomerPage search(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user,
            @Valid @RequestBody SearchRequest request) {
        var ctx = access.authorize(secret, user, tenant, product, "customer:read");
        return customers.search(ctx, request.query(), request.offset(), request.limit());
    }

    @GetMapping("/customer-count")
    public java.util.Map<String, Integer> count(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user) {
        return java.util.Map.of(
                "count",
                customers.count(access.authorize(secret, user, tenant, product, "customer:read")));
    }

    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public Receipt create(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user,
            @Valid @RequestBody ApplicationInput body) {
        return applications.create(
                access.authorize(secret, user, tenant, product, "application:create"), body);
    }
}
