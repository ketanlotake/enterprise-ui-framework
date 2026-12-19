import 'server-only';
import {
    createApplicationServer,
    getCustomersServer,
    transitionApplicationServer,
} from '#app/data-access/server.ts';
import type { ApplicationInput, Customer, WorkflowTransition } from '#app/data-access/index.ts';
import { resolveStageChecks, type AppContext, type ProcessId } from '#app/configuration/index.ts';
import { chooseDestination } from '#app/processes/application/definition/rules.ts';
import { configuredFieldIssues } from '#framework/configuration/index.ts';
import { RequestError } from '#framework/request-pipeline/index.ts';
import type { RequestContext, Service } from '#framework/request-pipeline/index.ts';
/** Validate input-stage data against its scoped constraints; one rules load per request. */
async function checkInput(
    context: RequestContext<AppContext>,
    processId: ProcessId,
    input: ApplicationInput,
) {
    const checks = await resolveStageChecks(context, processId, 'registration');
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
        await checkInput(context, 'application', input);
        return createApplicationServer(context, input);
    },
});

/** Each process's committed-step transport to its supporting service. */
const processTransports = Object.freeze({
    application: transitionApplicationServer,
} satisfies Record<ProcessId, typeof transitionApplicationServer>);

/** Validates a step, picks NEXT's destination on the server and commits it (ADR-046, ADR-047). */
export const processService = Object.freeze({
    async executionDomain(
        context: RequestContext<AppContext>,
        { processId, transition: input }: { processId: ProcessId; transition: WorkflowTransition },
    ) {
        const commit = processTransports[processId];
        if (!input.data) return commit(context, input);
        const checks = await checkInput(context, processId, input.data);
        if (input.action !== 'NEXT') return commit(context, input);
        // NEXT carries the data its rules read, so the server picks the destination itself from
        // the same rules it validated with, and rejects a different browser proposal (ADR-045).
        const expected = chooseDestination(checks.next.NEXT, {
            tenantId: context.tenantId,
            productId: context.productId,
            model: input.data,
        });
        if (input.requestedScreenId !== undefined && input.requestedScreenId !== expected)
            throw new RequestError(400);
        return commit(context, { ...input, requestedScreenId: expected });
    },
});
