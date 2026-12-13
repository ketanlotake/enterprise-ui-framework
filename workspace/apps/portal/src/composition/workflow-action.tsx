'use server';
import { headers } from 'next/headers';
import { workflowTransitionSchema } from '@company/data-access';
import { can } from '@company/platform-context';
import { resolveAuthorizedContext } from '../access/context';
import { workflowService } from '../api/services';
import { composeApplicationScreen } from './compose-application-screen';

/** Single POST: authorization, durable transition, configuration, and RSC view. */
export async function advanceApplication(tenant: string, product: string, input: unknown) {
    const requestHeaders = await headers();
    if (process.env.APP_ORIGIN && requestHeaders.get('origin') !== process.env.APP_ORIGIN)
        throw Error('Invalid request origin');
    const parsed = workflowTransitionSchema.safeParse(input);
    if (!parsed.success) throw Error('Invalid workflow request');
    const requestId = crypto.randomUUID();
    const authorized = await resolveAuthorizedContext(tenant, product, requestId);
    if (!can(authorized, 'application:create')) throw Error('Permission denied');
    const context = Object.freeze({
        ...authorized,
        permissions: Object.freeze([...authorized.permissions]),
        requestId,
    });
    const result = await workflowService.executionDomain(context, parsed.data);
    return {
        ...result,
        view: composeApplicationScreen(result.screen, result.payment, result.receiptId),
    };
}
