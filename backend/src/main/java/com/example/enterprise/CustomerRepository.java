package com.example.enterprise;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Repository;
import static com.example.enterprise.Models.*;
@Repository
public class CustomerRepository {
    private record Scope(String tenant, String product) {}
    private final ConcurrentHashMap<Scope, CopyOnWriteArrayList<Customer>> data = new ConcurrentHashMap<>();
    private CopyOnWriteArrayList<Customer> rows(Context ctx) {
        return data.computeIfAbsent(new Scope(ctx.tenantId(),ctx.productId()), scope -> new CopyOnWriteArrayList<>(List.of(
            new Customer(scope.tenant()+"-"+scope.product()+"-001", scope.tenant().equals("alpha")?"Alpha Sample Customer":"Beta Sample Customer", scope.tenant()+"@example.test")
        )));
    }
    public List<Customer> list(Context ctx) { return List.copyOf(rows(ctx)); }
    public void add(Context ctx, Customer customer) { rows(ctx).add(customer); }
}
