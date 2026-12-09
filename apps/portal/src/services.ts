import 'server-only';
import { createApplicationServer, getCustomersServer } from '@company/data-access/server';
import type { ApplicationInput, Customer } from '@company/data-access';
import type { RequestContext, Service } from './request-pipeline';
// Constructor injection; these objects never retain request-specific fields.
class CustomerService implements Service<undefined, Customer[]> {
    constructor(private readonly load: typeof getCustomersServer) {}
    executionDomain(context: RequestContext) { return this.load(context); }
}
class ApplicationService implements Service<ApplicationInput, { id: string }> {
    constructor(private readonly save: typeof createApplicationServer) {}
    executionDomain(context: RequestContext, input: ApplicationInput) { return this.save(context, input); }
}
export const customerService: Service<undefined, Customer[]> = new CustomerService(getCustomersServer);
export const applicationService: Service<ApplicationInput, { id: string }> = new ApplicationService(createApplicationServer);
