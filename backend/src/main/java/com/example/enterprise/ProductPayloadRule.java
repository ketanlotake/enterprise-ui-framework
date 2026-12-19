package com.example.enterprise;

import com.example.enterprise.Models.ApplicationInput;

/** Product-owned payload registration. The shared service only checks applicability. */
public interface ProductPayloadRule {
    String productId();

    String payloadName();

    boolean isPresent(ApplicationInput input);
}
