package com.example.enterprise;
import jakarta.validation.constraints.*;
import java.util.List;
public final class Models {
    private Models() {}
    public record Context(String tenantId, String productId, String userId, List<String> permissions, String locale) {}
    public record Customer(String id, String name, String email) {}
    public record ApplicationInput(@NotBlank @Size(max=100) String name,
        @NotBlank @Email @Size(max=254) String email,
        @NotBlank @Size(max=200) String address,
        @NotBlank @Size(max=100) String insuredPersonName,
        @NotBlank @Size(max=100) String agentCode,
        @NotBlank String coverage, @Size(max=100) String employer,
        @NotBlank String payment) {}
    public record Receipt(String id) {}
}
