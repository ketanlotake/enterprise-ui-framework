package com.example.enterprise;

import com.example.enterprise.Models.ApplicationInput;

/** Product-owned payload registration. The owning product enforces its payload contract. */
public interface ProductPayloadRule {
    String productId();

    String payloadName();

    boolean isPresent(ApplicationInput input);

    void validate(ApplicationInput input);
}
