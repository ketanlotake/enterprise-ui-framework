import 'server-only';
import { createApplicationServer, getCustomersServer } from '#app/data-access/server.ts';
import type { ApplicationInput, Customer, ProcessTransition } from '#app/data-access/index.ts';
import {
    processRegistration,
    resolveStageChecks,
    type AppContext,
    type ProcessId,
} from '#app/configuration/index.ts';
import { chooseDestination, configuredFieldIssues } from '#framework/configuration/index.ts';
import { RequestError } from '#framework/request-pipeline/index.ts';
import type { RequestContext, Service } from '#framework/request-pipeline/index.ts';
import { processBinding, type ProcessCommitOf } from './process-bindings';
/** Validate a process's input-stage data against its scoped constraints; one rules load. */
async function checkInput(
    context: RequestContext<AppContext>,
    processId: ProcessId,
    input: Readonly<Record<string, unknown>>,
) {
    const checks = await resolveStageChecks(context, processId);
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

/**
 * Validates a step, picks NEXT's destination on the server and commits it, for any registered
 * process (ADR-046, ADR-047, ADR-048). It reads only the process's registration and binding.
 */
export const processService = Object.freeze({
    async executionDomain<P extends ProcessId>(
        context: RequestContext<AppContext>,
        { processId, transition: input }: { processId: P; transition: ProcessTransition },
    ): Promise<ProcessCommitOf<P>> {
        const { commit } = processBinding(processId);
        // The binding returns its own process's checkpoint; the shared contract erases it.
        const commitAs = (transition: ProcessTransition) =>
            commit(context, transition) as Promise<ProcessCommitOf<P>>;
        if (!input.data) return commitAs(input);
        const checks = await checkInput(context, processId, input.data);
        if (input.action !== 'NEXT') return commitAs(input);
        // NEXT carries the data its rules read, so the server picks the destination itself from
        // the same rules it validated with, and rejects a different browser proposal (ADR-045).
        const expected = chooseDestination(
            checks.next.NEXT,
            { tenantId: context.tenantId, productId: context.productId, model: input.data },
            processRegistration(processId).rules,
        );
        if (input.requestedScreenId !== undefined && input.requestedScreenId !== expected)
            throw new RequestError(400);
        return commitAs({ ...input, requestedScreenId: expected });
    },
});
