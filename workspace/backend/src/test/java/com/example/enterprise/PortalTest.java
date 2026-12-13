// Input: Spring test context, generated configuration and mock HTTP requests.
// Flow: Exercise scope, permissions, application creation and backend field validation.
// Output: Backend integration regression assertions.

package com.example.enterprise;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "demo.secret=local-backend-secret-change-before-use")
@AutoConfigureMockMvc
class PortalTest {
    @Autowired MockMvc mvc;
    @Autowired ConfigurationMetadata metadata;

    @Test
    void generatedRulesRetainEffectiveScope() {
        var life = metadata.policy("delta-12", "life");
        org.junit.jupiter.api.Assertions.assertEquals(
                java.util.Set.of("20m"), life.coverageOptions());
        org.junit.jupiter.api.Assertions.assertTrue(life.employerRequired());
        var currency =
                life.fields().stream()
                        .filter(f -> f.path().equals("lifeDesign.currency"))
                        .findFirst()
                        .orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(
                java.util.Set.of("USD", "AUD", "JPY"), currency.options());
        org.junit.jupiter.api.Assertions.assertEquals("AUD", currency.defaultValue());
        org.junit.jupiter.api.Assertions.assertTrue(
                metadata.policy("delta-12", "health").fields().isEmpty());
        org.junit.jupiter.api.Assertions.assertFalse(metadata.supports("delta-33", "life"));
    }

    static final String SECRET = "local-backend-secret-change-before-use";
    static final String BODY =
            """
        {"name":"New Alpha","email":"new@example.test","address":"Tokyo","insuredPersonName":"Sample Insured","agentCode":"AG001","coverage":"10m","payment":"monthly"}
        """;

    @Test
    void unauthorized() throws Exception {
        mvc.perform(get("/api/v1/alpha/life/customers")).andExpect(status().isUnauthorized());
    }

    @Test
    void tenantIsolation() throws Exception {
        mvc.perform(
                        get("/api/v1/alpha/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "bob"))
                .andExpect(status().isForbidden());
    }

    @Test
    void readOnlyCannotWrite() throws Exception {
        mvc.perform(
                        post("/api/v1/beta/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "bob")
                                .contentType("application/json")
                                .content(BODY))
                .andExpect(status().isForbidden());
    }

    @Test
    void employerRequired() throws Exception {
        mvc.perform(
                        post("/api/v1/beta/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(BODY))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createAndIsolate() throws Exception {
        mvc.perform(
                        post("/api/v1/alpha/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(BODY))
                .andExpect(status().isCreated());
        mvc.perform(
                        get("/api/v1/beta/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'New Alpha')]").isEmpty());
    }

    @Test
    void childScopeAccessAndProductRules() throws Exception {
        mvc.perform(
                        get("/api/v1/delta-12/life/context")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "carol"))
                .andExpect(status().isOk());
        mvc.perform(
                        get("/api/v1/delta-13/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "carol"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        get("/api/v1/delta/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "carol"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        get("/api/v1/delta-33/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isNotFound());
        String valid =
                BODY.replace("10m", "20m")
                        .replace("\"payment\"", "\"employer\":\"Example\",\"payment\"")
                        .replace("New Alpha", "New Delta 12");
        mvc.perform(
                        post("/api/v1/delta-12/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(valid.replace("20m", "10m")))
                .andExpect(status().isBadRequest());
        mvc.perform(
                        post("/api/v1/delta-12/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(valid))
                .andExpect(status().isCreated());
        mvc.perform(
                        get("/api/v1/delta-13/life/customers")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'New Delta 12')]").isEmpty());
        mvc.perform(
                        get("/api/v1/delta-12/life/customer-count")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").isNumber());
    }

    @Test
    void configuredCurrencyIsValidatedAtBackend() throws Exception {
        String invalid =
                BODY.strip()
                        .replace("\"10m\"", "\"20m\"")
                        .replace("\"payment\"", "\"employer\":\"Example\",\"payment\"");
        invalid =
                invalid.substring(0, invalid.length() - 1)
                        + ",\"lifeDesign\":{\"referenceDate\":\"2026-12-10\",\"course\":\"optional\",\"currency\":\"CAD\",\"guaranteePeriod\":\"10\",\"rider\":\"none\",\"premiumMethod\":\"direct\",\"singlePremium\":\"1000\"}}";
        mvc.perform(
                        post("/api/v1/delta-12/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(invalid))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registeredProductPayloadCannotBeSubmittedToAnotherProduct() throws Exception {
        String valid = BODY.strip().replace("\"10m\"", "\"standard\"");
        valid =
                valid.substring(0, valid.length() - 1)
                        + ",\"lifeDesign\":{\"referenceDate\":\"2026-12-10\",\"course\":\"optional\",\"currency\":\"JPY\",\"guaranteePeriod\":\"10\",\"rider\":\"none\",\"premiumMethod\":\"direct\",\"singlePremium\":\"1000\"}}";
        mvc.perform(
                        post("/api/v1/alpha/health/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(valid))
                .andExpect(status().isBadRequest());
        mvc.perform(
                        post("/api/v1/alpha/life/applications")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(valid.replace("\"standard\"", "\"10m\"")))
                .andExpect(status().isCreated());
    }
}
