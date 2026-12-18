package com.example.enterprise;

import static com.example.enterprise.Models.*;

import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/{tenant}/{product}/workflow-transitions")
public class WorkflowController {
    private final AccessService access;
    private final WorkflowService workflows;

    public WorkflowController(AccessService access, WorkflowService workflows) {
        this.access = access;
        this.workflows = workflows;
    }

    @GetMapping("/{workflowId}")
    public WorkflowService.Acknowledgement resume(
            @PathVariable String tenant,
            @PathVariable String product,
            @PathVariable UUID workflowId,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user) {
        Context context = access.authorize(secret, user, tenant, product, "application:create");
        return workflows.resume(context, workflowId);
    }

    @PostMapping
    public WorkflowService.Acknowledgement transition(
            @PathVariable String tenant,
            @PathVariable String product,
            @RequestHeader(value = "X-Demo-Secret", required = false) String secret,
            @RequestHeader(value = "X-Demo-User", required = false) String user,
            @Valid @RequestBody WorkflowService.Transition body) {
        Context context = access.authorize(secret, user, tenant, product, "application:create");
        return workflows.transition(context, body);
    }
}
