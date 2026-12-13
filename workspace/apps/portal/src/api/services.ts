import 'server-only';
import { SCREEN_IDS } from '#workspace/screen-identities';
import {
    createApplicationServer,
    getCustomersServer,
    transitionApplicationServer,
} from '@company/data-access/server';
import type { ApplicationInput, Customer, WorkflowTransition } from '@company/data-access';
import {
    resolveApplicationScreen,
    resolvePresentation,
    type AppContext,
} from '@company/platform-context';
import { configuredFieldIssues } from '@framework/configuration';
import { RequestError } from '@framework/request-pipeline';
import type { RequestContext, Service } from '@framework/request-pipeline';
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
        executionDomain(context, input) {
            if (
                configuredFieldIssues(
                    input,
                    resolvePresentation(
                        context.tenantId,
                        context.productId,
                        SCREEN_IDS.registration,
                    ),
                    SCREEN_IDS.registration,
                ).length
            )
                throw new RequestError(400);
            return save(context, input);
        },
    };
}
export const customerService = Object.freeze(createCustomerService(getCustomersServer));
export const applicationService = Object.freeze(createApplicationService(createApplicationServer));

export const workflowService = Object.freeze({
    async executionDomain(context: RequestContext<AppContext>, input: WorkflowTransition) {
        if (
            input.data &&
            configuredFieldIssues(
                input.data,
                resolvePresentation(context.tenantId, context.productId, SCREEN_IDS.registration),
                SCREEN_IDS.registration,
            ).length
        )
            throw new RequestError(400);
        const acknowledgement = await transitionApplicationServer(context, input);
        // The backend transaction has committed; no configuration HTTP request is needed.
        return {
            ...acknowledgement,
            screen: resolveApplicationScreen(context, acknowledgement.screenId),
        };
    },
});
