// Input: Shared backend domain and request/response field definitions.
// Flow: Declare typed immutable records; validation annotations constrain incoming fields.
// Output: Context, Customer, ApplicationInput, LifeDesign and Receipt contracts.

package com.example.enterprise;

import jakarta.validation.constraints.*;
import java.util.List;

public final class Models {
    private Models() {}

    public record Context(
            String tenantId,
            String productId,
            String userId,
            List<String> permissions,
            String locale) {}

    public record Customer(String id, String name, String email) {}

    public record ApplicationInput(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 200) String address,
            @NotBlank @Size(max = 100) String insuredPersonName,
            @NotBlank @Size(max = 100) String agentCode,
            @NotBlank String coverage,
            @Size(max = 100) String employer,
            @NotBlank String payment,
            @jakarta.validation.Valid LifeDesign lifeDesign) {}

    public record LifeDesign(
            @NotBlank String referenceDate,
            @NotBlank String course,
            @NotBlank String currency,
            @NotBlank String guaranteePeriod,
            @NotBlank String rider,
            @NotBlank String premiumMethod,
            @Size(max = 30) String accumulationRate,
            @Size(max = 30) String singlePremium,
            @Size(max = 30) String exchangeRate,
            @Size(max = 30) String crossRate,
            String receiptCurrency,
            @Size(max = 10) String installments,
            @Size(max = 30) String desiredPayment) {}

    public record Receipt(String id) {}
}
