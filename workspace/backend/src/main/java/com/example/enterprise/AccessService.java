package com.example.enterprise;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static com.example.enterprise.Models.*;
@Service
public class AccessService {
    private final String secret;
    private final TenantCatalog catalog;
    public AccessService(@Value("${demo.secret:}") String secret, TenantCatalog catalog) { this.secret = secret; this.catalog = catalog; }
    // Only a local demonstration: replace this trust boundary with validated OAuth2 JWTs.
    public Context authorize(String supplied, String user, String tenant, String product, String permission) {
        if (secret.length() < 24 || supplied == null || !MessageDigest.isEqual(secret.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (!catalog.supports(tenant, product))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if (!"alice".equals(user) && !("bob".equals(user) && "beta".equals(tenant)) && !("carol".equals(user) && "delta-12".equals(tenant)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        var permissions = "alice".equals(user) ? List.of("customer:read", "application:create") : List.of("customer:read");
        if (permission != null && !permissions.contains(permission)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return new Context(tenant, product, user, permissions, "en");
    }
}
