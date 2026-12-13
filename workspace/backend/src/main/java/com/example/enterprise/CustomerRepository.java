// Input: Authorized context and optional customer to store.
// Flow: Locate tenant/product-specific rows; list, count or append within that scope.
// Output: Scoped customer records or count; repository update on add.

package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Repository;

@Repository
public class CustomerRepository {
    private record Scope(String tenant, String product) {}

    private final ConcurrentHashMap<Scope, List<Customer>> data = new ConcurrentHashMap<>();

    private List<Customer> rows(Context ctx) {
        return data.computeIfAbsent(
                new Scope(ctx.tenantId(), ctx.productId()),
                scope ->
                        Collections.synchronizedList(
                                new ArrayList<>(
                                        List.of(
                                                DemoCustomerFixtures.initial(
                                                        scope.tenant(), scope.product())))));
    }

    public List<Customer> list(Context ctx) {
        var rows = rows(ctx);
        synchronized (rows) {
            return List.copyOf(rows);
        }
    }

    public int count(Context ctx) {
        return rows(ctx).size();
    }

    public void add(Context ctx, Customer customer) {
        rows(ctx).add(customer);
    }
}
