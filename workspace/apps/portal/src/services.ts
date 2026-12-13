// Input: Request-scoped AppContext and typed service input.
// Flow: Delegate each service execution to the corresponding server data-access operation.
// Output: Customer list or application receipt through singleton service instances.

import 'server-only';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { createApplicationServer, getCustomersServer } from '@company/data-access/server';
import type { ApplicationInput, Customer } from '@company/data-access';
import { resolvePresentation, type AppContext } from '@company/platform-context';
import { configuredFieldIssues } from '@framework/configuration';
import { RequestError } from '@framework/request-pipeline';
import type { RequestContext, Service } from '@framework/request-pipeline';
// Constructor injection; these objects never retain request-specific fields.
class CustomerService implements Service<undefined, Customer[], AppContext> {
    constructor(private readonly load: typeof getCustomersServer) {}
    executionDomain(context: RequestContext<AppContext>) {
        return this.load(context);
    }
}
class ApplicationService implements Service<ApplicationInput, { id: string }, AppContext> {
    constructor(private readonly save: typeof createApplicationServer) {}
    executionDomain(context: RequestContext<AppContext>, input: ApplicationInput) {
        if (
            configuredFieldIssues(
                input,
                resolvePresentation(context.tenantId, context.productId, SCREEN_IDS.registration),
                SCREEN_IDS.registration,
            ).length
        )
            throw new RequestError(400);
        return this.save(context, input);
    }
}
export const customerService: Service<undefined, Customer[], AppContext> = new CustomerService(
    getCustomersServer,
);
export const applicationService: Service<ApplicationInput, { id: string }, AppContext> =
    new ApplicationService(createApplicationServer);
