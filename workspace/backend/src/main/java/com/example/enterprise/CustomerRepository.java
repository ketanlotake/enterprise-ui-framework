package com.example.enterprise;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Repository;
import static com.example.enterprise.Models.*;
@Repository
public class CustomerRepository {
    private record Scope(String tenant, String product) {}
    private final ConcurrentHashMap<Scope, List<Customer>> data = new ConcurrentHashMap<>();
    private List<Customer> rows(Context ctx) {
        return data.computeIfAbsent(new Scope(ctx.tenantId(),ctx.productId()), scope -> Collections.synchronizedList(new ArrayList<>(List.of(
            new Customer(scope.tenant()+"-"+scope.product()+"-001", (scope.tenant().equals("alpha") ? "Alpha" : scope.tenant().equals("beta") ? "Beta" : scope.tenant())+" Sample Customer", scope.tenant()+"@example.test")
        ))));
    }
    public List<Customer> list(Context ctx) { var rows = rows(ctx); synchronized (rows) { return List.copyOf(rows); } }
    public int count(Context ctx) { return rows(ctx).size(); }
    public void add(Context ctx, Customer customer) { rows(ctx).add(customer); }
}
