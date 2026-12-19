import 'server-only';
import {
    createApplicationServer,
    getCustomersServer,
    transitionApplicationServer,
} from '#app/data-access/server.ts';
import type { ApplicationInput, Customer, WorkflowTransition } from '#app/data-access/index.ts';
import { resolveRegistrationChecks, type AppContext } from '#app/configuration/index.ts';
import { chooseDestination } from '#app/processes/application/definition/rules.ts';
import { configuredFieldIssues } from '#framework/configuration/index.ts';
import { RequestError } from '#framework/request-pipeline/index.ts';
import type { RequestContext, Service } from '#framework/request-pipeline/index.ts';
/** Validate registration data against its scoped constraints; one rules load per request. */
async function checkRegistration(context: RequestContext<AppContext>, input: ApplicationInput) {
    const checks = await resolveRegistrationChecks(context);
    if (configuredFieldIssues(input, checks.components, checks.screenId).length)
        throw new RequestError(400);
    return checks;
}

// Stateless service bindings; context is provided independently on every invocation.
export const customerService = Object.freeze<Service<undefined, Customer[], AppContext>>({
    executionDomain: getCustomersServer,
});
export const applicationService = Object.freeze<
    Service<ApplicationInput, { id: string }, AppContext>
>({
    async executionDomain(context, input) {
        await checkRegistration(context, input);
        return createApplicationServer(context, input);
    },
});

export const workflowService = Object.freeze({
    async executionDomain(context: RequestContext<AppContext>, input: WorkflowTransition) {
        if (!input.data) return transitionApplicationServer(context, input);
        const checks = await checkRegistration(context, input.data);
        if (input.action !== 'NEXT') return transitionApplicationServer(context, input);
        // NEXT carries the data its rules read, so the server picks the destination itself from
        // the same rules it validated with, and rejects a different browser proposal (ADR-045).
        const expected = chooseDestination(checks.next.NEXT, {
            tenantId: context.tenantId,
            productId: context.productId,
            model: input.data,
        });
        if (input.requestedScreenId !== undefined && input.requestedScreenId !== expected)
            throw new RequestError(400);
        return transitionApplicationServer(context, { ...input, requestedScreenId: expected });
    },
});
