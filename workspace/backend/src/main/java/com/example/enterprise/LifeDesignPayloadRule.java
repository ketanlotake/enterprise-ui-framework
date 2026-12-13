package com.example.enterprise;

import com.example.enterprise.Models.ApplicationInput;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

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

    /** Mirror the existing demo transport contract, not unapproved insurer rules. */
    public void validate(ApplicationInput input) {
        var d = input.lifeDesign();
        if (d == null) throw invalid();
        if (d.referenceDate() == null || !d.referenceDate().matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))
            throw invalid();
        try {
            LocalDate.parse(d.referenceDate());
        } catch (DateTimeParseException e) {
            throw invalid();
        }
        option(d.course(), Set.of("regular", "optional", "accumulation"));
        option(d.currency(), Set.of("USD", "AUD", "JPY"));
        option(d.guaranteePeriod(), Set.of("5", "10", "20", "lifetime"));
        option(d.rider(), Set.of("none", "yen", "foreign"));
        option(d.premiumMethod(), Set.of("direct", "desired"));
        if (d.receiptCurrency() != null && !d.receiptCurrency().isEmpty())
            option(d.receiptCurrency(), Set.of("JPY", "foreign"));
        if ("direct".equals(d.premiumMethod())) positive(d.singlePremium(), true, false);
        if ("desired".equals(d.premiumMethod())) positive(d.desiredPayment(), true, false);
        if (!"JPY".equals(d.currency())) positive(d.exchangeRate(), true, false);
        if ("AUD".equals(d.currency())) positive(d.crossRate(), false, false);
        positive(d.accumulationRate(), false, false);
        if ("regular".equals(d.course())) {
            positive(d.installments(), true, true);
            option(d.receiptCurrency(), Set.of("JPY", "foreign"));
        }
    }

    private static void option(String value, Set<String> allowed) {
        if (value == null || !allowed.contains(value)) throw invalid();
    }

    private static void positive(String value, boolean required, boolean integer) {
        if (value == null || value.isEmpty()) {
            if (required) throw invalid();
            return;
        }
        if (!value.matches("[0-9]+(\\.[0-9]+)?")) throw invalid();
        var number = new BigDecimal(value);
        if (number.signum() <= 0
                || (integer
                        && (number.stripTrailingZeros().scale() > 0
                                || number.compareTo(new BigDecimal("9007199254740991")) > 0)))
            throw invalid();
    }

    private static ResponseStatusException invalid() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Life product validation failed");
    }
}
