// Input: Product-specific application payload requirements.
// Flow: Declare the product identifier, payload name and presence-check contract.
// Output: Interface consumed by application validation.

package com.example.enterprise;

import com.example.enterprise.Models.ApplicationInput;

/** Product-owned payload registration. The shared service only checks applicability. */
public interface ProductPayloadRule {
    String productId();

    String payloadName();

    boolean isPresent(ApplicationInput input);
}
