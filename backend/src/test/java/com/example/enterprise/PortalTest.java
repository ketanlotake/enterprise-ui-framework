package com.example.enterprise;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
        properties = {
            "demo.secret=local-backend-secret-change-before-use",
            "spring.datasource.url=jdbc:h2:mem:portaltest;DB_CLOSE_DELAY=-1"
        })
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
        org.junit.jupiter.api.Assertions.assertEquals(
                java.util.List.of("A101", "A102", "A103"),
                java.util.List.copyOf(life.processDefinition().values()));
        // Next-screen lists exported from the screen actions (ADR-045).
        org.junit.jupiter.api.Assertions.assertEquals(
                java.util.Set.of("A102"), life.allowedNext("A101", "NEXT"));
        org.junit.jupiter.api.Assertions.assertEquals(
                java.util.Set.of("A101", "A103"), life.allowedNext("A102", "BACK"));
        org.junit.jupiter.api.Assertions.assertTrue(life.allowedNext("A103", "NEXT").isEmpty());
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

    @Test
    void workflowRequiresCommittedDraftAndRejectsStaleTransitions() throws Exception {
        String id = java.util.UUID.randomUUID().toString();
        String path = "/api/v1/alpha/life/workflow-transitions";
        String prefix = "{\"workflowId\":\"" + id + "\",\"version\":";
        String next = prefix + "0,\"action\":\"NEXT\",\"data\":" + BODY + "}";
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(prefix + "0,\"action\":\"SUBMIT\"}"))
                .andExpect(status().isConflict());
        mvc.perform(
                        get(path + "/" + id)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isNotFound());
        // An ineligible destination must not commit the draft; the same version can be corrected.
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(
                                        prefix
                                                + "0,\"action\":\"NEXT\",\"requestedScreenId\":\"A103\",\"data\":"
                                                + BODY
                                                + "}"))
                .andExpect(status().isBadRequest());
        for (int i = 0; i < 2; i++) {
            mvc.perform(
                            post(path)
                                    .header("X-Demo-Secret", SECRET)
                                    .header("X-Demo-User", "alice")
                                    .contentType("application/json")
                                    .content(next))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.version").value(1))
                    .andExpect(jsonPath("$.screenId").value("A102"))
                    .andExpect(jsonPath("$.model.name").value("New Alpha"));
            mvc.perform(
                            get(path + "/" + id)
                                    .header("X-Demo-Secret", SECRET)
                                    .header("X-Demo-User", "alice"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.version").value(1))
                    .andExpect(jsonPath("$.screenId").value("A102"))
                    .andExpect(jsonPath("$.model.name").value("New Alpha"));
        }
        mvc.perform(
                        get("/api/v1/beta/life/workflow-transitions/" + id)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isNotFound());
        mvc.perform(
                        get(path + "/" + id)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "bob"))
                .andExpect(status().isForbidden());
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(prefix + "0,\"action\":\"BACK\"}"))
                .andExpect(status().isConflict());
        mvc.perform(
                        post("/api/v1/beta/life/workflow-transitions")
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(prefix + "1,\"action\":\"SUBMIT\"}"))
                .andExpect(status().isConflict());
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(
                                        prefix
                                                + "1,\"action\":\"SUBMIT\",\"requestedScreenId\":\"A101\"}"))
                .andExpect(status().isBadRequest());
        String submit = prefix + "1,\"action\":\"SUBMIT\",\"requestedScreenId\":\"A103\"}";
        String first =
                mvc.perform(
                                post(path)
                                        .header("X-Demo-Secret", SECRET)
                                        .header("X-Demo-User", "alice")
                                        .contentType("application/json")
                                        .content(submit))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.screenId").value("A103"))
                        .andReturn()
                        .getResponse()
                        .getContentAsString();
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(submit))
                .andExpect(status().isOk())
                .andExpect(content().json(first));
        mvc.perform(
                        get(path + "/" + id)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isOk())
                .andExpect(content().json(first));
        mvc.perform(
                        post(path)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice")
                                .contentType("application/json")
                                .content(prefix + "2,\"action\":\"VIEW_DETAILS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.screenId").value("A102"));
        mvc.perform(
                        get(path + "/" + id)
                                .header("X-Demo-Secret", SECRET)
                                .header("X-Demo-User", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(3))
                .andExpect(jsonPath("$.screenId").value("A102"))
                .andExpect(jsonPath("$.receiptId").isNotEmpty())
                .andExpect(jsonPath("$.model.name").value("New Alpha"));
    }
}
