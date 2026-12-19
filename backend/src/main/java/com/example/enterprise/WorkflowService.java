package com.example.enterprise;

import static com.example.enterprise.Models.*;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WorkflowService {
    public enum Action {
        NEXT,
        BACK,
        SUBMIT,
        VIEW_DETAILS,
        BACK_TO_COMPLETION
    }

    public record Transition(
            @NotNull UUID workflowId,
            @PositiveOrZero long version,
            @NotNull Action action,
            @Valid ApplicationInput data,
            String requestedScreenId) {}

    public record Acknowledgement(
            UUID workflowId,
            long version,
            String screenId,
            String receiptId,
            String payment,
            ApplicationInput model) {}

    private record Checkpoint(
            long version, String step, String payload, String lastAction, String receiptId) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final ApplicationService applications;
    private final ConfigurationMetadata metadata;

    public WorkflowService(
            JdbcTemplate jdbc,
            ObjectMapper mapper,
            ApplicationService applications,
            ConfigurationMetadata metadata) {
        this.jdbc = jdbc;
        this.mapper = mapper;
        this.applications = applications;
        this.metadata = metadata;
        jdbc.execute(
                """
                create table if not exists application_workflow (
                    tenant_id varchar(100) not null, product_id varchar(100) not null,
                    user_id varchar(100) not null, workflow_id varchar(36) not null,
                    version_no bigint not null, step varchar(20) not null,
                    payload clob not null, last_action varchar(32) not null,
                    receipt_id varchar(36), customer_name varchar(100), customer_email varchar(254),
                    primary key (tenant_id, product_id, user_id, workflow_id)
                )
                """);
    }

    private String encode(ApplicationInput data) {
        try {
            return mapper.writeValueAsString(data);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot encode workflow", e);
        }
    }

    private ApplicationInput decode(String data) {
        try {
            return mapper.readValue(data, ApplicationInput.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot decode workflow", e);
        }
    }

    private static ResponseStatusException conflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Workflow state conflict");
    }

    /** The scope's process (generated from TypeScript) names the screen for each stage. */
    private String screen(Context ctx, String step) {
        String stage = step.equals("details") ? "confirmation" : step;
        String screen = metadata.policy(ctx.tenantId(), ctx.productId()).processDefinition().get(stage);
        if (screen == null) throw new IllegalStateException("Unknown workflow step");
        return screen;
    }

    /** The screen action whose next-screen list governs a workflow action (ADR-045). */
    private static String screenAction(Action action) {
        return switch (action) {
            case NEXT -> "NEXT";
            case BACK, BACK_TO_COMPLETION -> "BACK";
            case SUBMIT -> "SUBMIT";
            case VIEW_DETAILS -> "DETAILS";
        };
    }

    /**
     * The destination must be on the current screen action's allowed list for this scope and must
     * be the screen of the resulting workflow stage. A missing proposal is checked the same way.
     */
    private void requireEligibleDestination(Context ctx, Transition request, String step) {
        String fromStep =
                switch (request.action()) {
                    case NEXT -> "registration";
                    case BACK, SUBMIT -> "confirmation";
                    case VIEW_DETAILS -> "completion";
                    case BACK_TO_COMPLETION -> "details";
                };
        String target = screen(ctx, step);
        String proposed =
                request.requestedScreenId() == null ? target : request.requestedScreenId();
        boolean allowed =
                metadata.policy(ctx.tenantId(), ctx.productId())
                        .allowedNext(screen(ctx, fromStep), screenAction(request.action()))
                        .contains(proposed);
        if (!allowed || !proposed.equals(target))
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Ineligible workflow destination");
    }

    @Transactional(readOnly = true)
    public Acknowledgement resume(Context ctx, UUID workflowId) {
        var rows =
                jdbc.query(
                        """
                        select version_no, step, payload, last_action, receipt_id
                        from application_workflow
                        where tenant_id=? and product_id=? and user_id=? and workflow_id=?
                        """,
                        (rs, n) ->
                                new Checkpoint(
                                        rs.getLong(1),
                                        rs.getString(2),
                                        rs.getString(3),
                                        rs.getString(4),
                                        rs.getString(5)),
                        ctx.tenantId(),
                        ctx.productId(),
                        ctx.userId(),
                        workflowId.toString());
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        Checkpoint saved = rows.getFirst();
        ApplicationInput model = decode(saved.payload());
        return new Acknowledgement(
                workflowId,
                saved.version(),
                screen(ctx, saved.step()),
                saved.receiptId(),
                model.payment(),
                model);
    }

    @Transactional
    public Acknowledgement transition(Context ctx, Transition request) {
        String id = request.workflowId().toString();
        Action action = request.action();
        if ((action == Action.NEXT) != (request.data() != null))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        var rows =
                jdbc.query(
                        """
                        select version_no, step, payload, last_action, receipt_id
                        from application_workflow
                        where tenant_id=? and product_id=? and user_id=? and workflow_id=?
                        for update
                        """,
                        (rs, n) ->
                                new Checkpoint(
                                        rs.getLong(1),
                                        rs.getString(2),
                                        rs.getString(3),
                                        rs.getString(4),
                                        rs.getString(5)),
                        ctx.tenantId(),
                        ctx.productId(),
                        ctx.userId(),
                        id);
        Checkpoint old = rows.isEmpty() ? null : rows.getFirst();
        if (old == null) {
            if (request.version() != 0 || action != Action.NEXT) throw conflict();
            applications.validate(ctx, request.data());
            requireEligibleDestination(ctx, request, "confirmation");
            try {
                jdbc.update(
                        """
                        insert into application_workflow
                        (tenant_id, product_id, user_id, workflow_id, version_no, step, payload, last_action)
                        values (?, ?, ?, ?, 1, 'confirmation', ?, 'NEXT')
                        """,
                        ctx.tenantId(),
                        ctx.productId(),
                        ctx.userId(),
                        id,
                        encode(request.data()));
            } catch (DuplicateKeyException e) {
                throw conflict();
            }
            return new Acknowledgement(
                    request.workflowId(),
                    1,
                    screen(ctx, "confirmation"),
                    null,
                    request.data().payment(),
                    request.data());
        }
        // Safe replay of the immediately preceding operation after a lost response.
        if (old.version() - 1 == request.version()
                && old.lastAction().equals(action.name())
                && (action != Action.NEXT || decode(old.payload()).equals(request.data()))) {
            requireEligibleDestination(ctx, request, old.step());
            ApplicationInput saved = decode(old.payload());
            return new Acknowledgement(
                    request.workflowId(),
                    old.version(),
                    screen(ctx, old.step()),
                    old.receiptId(),
                    saved.payment(),
                    saved);
        }
        if (old.version() != request.version()) throw conflict();

        String step = old.step();
        ApplicationInput data = decode(old.payload());
        String receipt = old.receiptId();
        switch (action) {
            case NEXT -> {
                if (!step.equals("registration")) throw conflict();
                data = request.data();
                applications.validate(ctx, data);
                step = "confirmation";
            }
            case BACK -> {
                if (!step.equals("confirmation")) throw conflict();
                step = "registration";
            }
            case SUBMIT -> {
                if (!step.equals("confirmation")) throw conflict();
                applications.validate(ctx, data);
                receipt = UUID.randomUUID().toString();
                step = "completion";
            }
            case VIEW_DETAILS -> {
                if (!step.equals("completion")) throw conflict();
                step = "details";
            }
            case BACK_TO_COMPLETION -> {
                if (!step.equals("details")) throw conflict();
                step = "completion";
            }
        }
        requireEligibleDestination(ctx, request, step);
        long version = old.version() + 1;
        jdbc.update(
                """
                update application_workflow
                set version_no=?, step=?, payload=?, last_action=?, receipt_id=?,
                    customer_name=?, customer_email=?
                where tenant_id=? and product_id=? and user_id=? and workflow_id=?
                """,
                version,
                step,
                encode(data),
                action.name(),
                receipt,
                receipt == null ? null : data.name().trim(),
                receipt == null ? null : data.email(),
                ctx.tenantId(),
                ctx.productId(),
                ctx.userId(),
                id);
        return new Acknowledgement(
                request.workflowId(), version, screen(ctx, step), receipt, data.payment(), data);
    }
}
