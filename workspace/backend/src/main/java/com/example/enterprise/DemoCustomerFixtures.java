// Input: Tenant and product identifiers.
// Flow: Construct the initial scoped demo customer using fixture data.
// Output: Initial Customer record.

package com.example.enterprise;

import static com.example.enterprise.Models.Customer;

import java.util.Map;

/** Display-only sample data; not part of repository behavior. */
final class DemoCustomerFixtures {
    private static final Map<String, String> DISPLAY_NAMES =
            Map.of("alpha", "Alpha", "beta", "Beta");

    private DemoCustomerFixtures() {}

    static Customer initial(String tenant, String product) {
        return new Customer(
                tenant + "-" + product + "-001",
                DISPLAY_NAMES.getOrDefault(tenant, tenant) + " Sample Customer",
                tenant + "@example.test");
    }
}
