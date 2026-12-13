// Input: Requested tenant/product, demo user, supplied secret and permission.
// Flow: Validate secret, supported scope and user access; construct authorized context.
// Output: Authorized Context or access rejection.

package com.example.enterprise;

import static com.example.enterprise.Models.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccessService {
    private final String secret;
    private final TenantCatalog catalog;
    private final DemoAccessDirectory directory;

    public AccessService(
            @Value("${demo.secret:}") String secret,
            TenantCatalog catalog,
            DemoAccessDirectory directory) {
        this.secret = secret;
        this.catalog = catalog;
        this.directory = directory;
    }

    // Only a local demonstration: replace this trust boundary with validated OAuth2 JWTs.
    public Context authorize(
            String supplied, String user, String tenant, String product, String permission) {
        if (secret.length() < 24
                || supplied == null
                || !MessageDigest.isEqual(
                        secret.getBytes(StandardCharsets.UTF_8),
                        supplied.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!catalog.supports(tenant, product))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var entry = directory.find(user);
        if (entry == null || !entry.allows(tenant))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        var permissions = entry.permissions();
        if (permission != null && !permissions.contains(permission))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return new Context(tenant, product, user, permissions, "en");
    }
}
