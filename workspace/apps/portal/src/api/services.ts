import 'server-only';
import { SCREEN_IDS } from '#workspace/screen-identities';
import {
    createApplicationServer,
    getCustomersServer,
    transitionApplicationServer,
} from '@company/data-access/server';
import type { ApplicationInput, Customer, WorkflowTransition } from '@company/data-access';
import { resolvePresentation, type AppContext } from '@company/platform-context';
import { configuredFieldIssues } from '@framework/configuration';
import { RequestError } from '@framework/request-pipeline';
import type { RequestContext, Service } from '@framework/request-pipeline';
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

// Dependencies are assembled once; every invocation owns its context and input.
function createCustomerService(
    load: typeof getCustomersServer,
): Service<undefined, Customer[], AppContext> {
    return {
        executionDomain: (context) => load(context),
    };
}
function createApplicationService(
    save: typeof createApplicationServer,
): Service<ApplicationInput, { id: string }, AppContext> {
    return {
        async executionDomain(context, input) {
            await validateRegistration(context, input);
            return save(context, input);
        },
    };
}
export const customerService = Object.freeze(createCustomerService(getCustomersServer));
export const applicationService = Object.freeze(createApplicationService(createApplicationServer));

export const workflowService = Object.freeze({
    async executionDomain(context: RequestContext<AppContext>, input: WorkflowTransition) {
        if (input.data) await validateRegistration(context, input.data);
        return transitionApplicationServer(context, input);
    },
});
