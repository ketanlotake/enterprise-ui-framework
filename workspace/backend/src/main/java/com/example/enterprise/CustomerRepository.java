package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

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

    public record CustomerPage(
            List<Customer> items, int total, int totalCustomers, int offset, int limit) {}

    /** Bound the durable query; preserve the small legacy demo list until that API is retired. */
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public CustomerPage search(Context ctx, String query, int offset, int limit) {
        String term = query.strip().toLowerCase(Locale.ROOT);
        var legacy = rows(ctx);
        List<Customer> matches;
        int legacyTotal;
        synchronized (legacy) {
            legacyTotal = legacy.size();
            matches =
                    legacy.stream()
                            .filter(
                                    c ->
                                            (c.name() + " " + c.email())
                                                    .toLowerCase(Locale.ROOT)
                                                    .contains(term))
                            .toList();
        }
        String scope =
                " from application_workflow where tenant_id=? and product_id=? and receipt_id is not null";
        String condition = " and locate(?, lower(customer_name || ' ' || customer_email)) > 0";
        int durableTotal =
                jdbc.queryForObject(
                        "select count(*)" + scope, Integer.class, ctx.tenantId(), ctx.productId());
        int durableMatches =
                term.isEmpty()
                        ? durableTotal
                        : jdbc.queryForObject(
                                "select count(*)" + scope + condition,
                                Integer.class,
                                ctx.tenantId(),
                                ctx.productId(),
                                term);
        var result =
                new ArrayList<>(
                        matches.subList(
                                Math.min(offset, matches.size()),
                                Math.min(offset + limit, matches.size())));
        int remaining = limit - result.size();
        if (remaining > 0 && durableMatches > 0) {
            int durableOffset = Math.max(0, offset - matches.size());
            if (durableOffset < durableMatches) {
                String sql =
                        "select receipt_id, customer_name, customer_email"
                                + scope
                                + (term.isEmpty() ? "" : condition)
                                + " order by receipt_id limit ? offset ?";
                var params = new ArrayList<Object>(List.of(ctx.tenantId(), ctx.productId()));
                if (!term.isEmpty()) params.add(term);
                params.add(remaining);
                params.add(durableOffset);
                result.addAll(
                        jdbc.query(
                                sql,
                                (rs, n) ->
                                        new Customer(
                                                rs.getString(1), rs.getString(2), rs.getString(3)),
                                params.toArray()));
            }
        }
        return new CustomerPage(
                List.copyOf(result),
                matches.size() + durableMatches,
                legacyTotal + durableTotal,
                offset,
                limit);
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
