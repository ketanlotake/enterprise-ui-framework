import 'server-only';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import {
    createApplicationServer,
    getCustomersServer,
    transitionApplicationServer,
} from '#app/data-access/server.ts';
import type { ApplicationInput, Customer, WorkflowTransition } from '#app/data-access/index.ts';
import { resolvePresentation, type AppContext } from '#app/configuration/index.ts';
import { configuredFieldIssues } from '#framework/configuration/index.ts';
import { RequestError } from '#framework/request-pipeline/index.ts';
import type { RequestContext, Service } from '#framework/request-pipeline/index.ts';
async function validateRegistration(context: RequestContext<AppContext>, input: ApplicationInput) {
    if (
        configuredFieldIssues(
            input,
            await resolvePresentation(context.tenantId, context.productId, SCREEN_IDS.registration),
            SCREEN_IDS.registration,
        ).length
    )
        throw new RequestError(400);
}

// Stateless service bindings; context is provided independently on every invocation.
export const customerService = Object.freeze<Service<undefined, Customer[], AppContext>>({
    executionDomain: getCustomersServer,
});
export const applicationService = Object.freeze<
    Service<ApplicationInput, { id: string }, AppContext>
>({
    async executionDomain(context, input) {
        await validateRegistration(context, input);
        return createApplicationServer(context, input);
    },
});

export const workflowService = Object.freeze({
    async executionDomain(context: RequestContext<AppContext>, input: WorkflowTransition) {
        if (input.data) await validateRegistration(context, input.data);
        return transitionApplicationServer(context, input);
    },
});
