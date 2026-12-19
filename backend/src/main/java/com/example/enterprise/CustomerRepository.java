package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CustomerRepository {
    private record Scope(String tenant, String product) {}

    private final ConcurrentHashMap<Scope, List<Customer>> data = new ConcurrentHashMap<>();
    private final JdbcTemplate jdbc;

    public CustomerRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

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
            var result = new ArrayList<>(rows);
            result.addAll(
                    jdbc.query(
                            "select receipt_id, customer_name, customer_email from application_workflow where tenant_id=? and product_id=? and receipt_id is not null",
                            (rs, n) ->
                                    new Customer(rs.getString(1), rs.getString(2), rs.getString(3)),
                            ctx.tenantId(),
                            ctx.productId()));
            return List.copyOf(result);
        }
    }

    public int count(Context ctx) {
        return rows(ctx).size()
                + jdbc.queryForObject(
                        "select count(*) from application_workflow where tenant_id=? and product_id=? and receipt_id is not null",
                        Integer.class,
                        ctx.tenantId(),
                        ctx.productId());
    }

    public void add(Context ctx, Customer customer) {
        rows(ctx).add(customer);
    }
}
