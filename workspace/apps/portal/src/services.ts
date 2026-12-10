import 'server-only';
import { createApplicationServer, getCustomersServer } from '@company/data-access/server';
import type { ApplicationInput, Customer } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import type { RequestContext, Service } from '@framework/request-pipeline';
// Constructor injection; these objects never retain request-specific fields.
class CustomerService implements Service<undefined, Customer[], AppContext> {
    constructor(private readonly load: typeof getCustomersServer) {}
    executionDomain(context: RequestContext<AppContext>) { return this.load(context); }
}
class ApplicationService implements Service<ApplicationInput, { id: string }, AppContext> {
    constructor(private readonly save: typeof createApplicationServer) {}
    executionDomain(context: RequestContext<AppContext>, input: ApplicationInput) { return this.save(context, input); }
}
export const customerService: Service<undefined, Customer[], AppContext> = new CustomerService(getCustomersServer);
export const applicationService: Service<ApplicationInput, { id: string }, AppContext> = new ApplicationService(createApplicationServer);
