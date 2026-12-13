// Input: Application input containing optional product payload.
// Flow: Identify the life product payload and test whether it is present.
// Output: Product payload rule used by application validation.

package com.example.enterprise;

import com.example.enterprise.Models.ApplicationInput;
import org.springframework.stereotype.Component;

@Component
public final class LifeDesignPayloadRule implements ProductPayloadRule {
    public String productId() {
        return "life";
    }

    public String payloadName() {
        return "Life product design";
    }

    public boolean isPresent(ApplicationInput input) {
        return input.lifeDesign() != null;
    }
}
