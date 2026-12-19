'use server';
import { headers } from 'next/headers';
import { ApiError, workflowTransitionSchema } from '#app/data-access/index.ts';
import {
    can,
    expectedRegistrationNext,
    resolveApplicationScreen,
} from '#app/configuration/index.ts';
import { RequestError } from '#framework/request-pipeline/index.ts';
import { resolveAuthorizedContext } from '../access/context';
import { workflowService } from '../api/services';
import { composeApplicationScreen } from '#app/journeys/application/client/entries.server.tsx';
import { screenNext } from '#app/journeys/application/definition/rules.ts';

/** Single POST: authorization, durable transition, configuration, and RSC view. */
export async function advanceApplication(tenant: string, product: string, input: unknown) {
    const requestHeaders = await headers();
    if (process.env.APP_ORIGIN && requestHeaders.get('origin') !== process.env.APP_ORIGIN)
        throw Error('Invalid request origin');
    const parsed = workflowTransitionSchema.safeParse(input);
    if (!parsed.success) return { rejected: true } as const;
    const requestId = crypto.randomUUID();
    const authorized = await resolveAuthorizedContext(tenant, product, requestId).catch(
        (error: unknown) => {
            if (error instanceof RequestError && error.status === 401) return null;
            throw error;
        },
    );
    if (!authorized) return { sessionExpired: true } as const;
    if (!can(authorized, 'application:create')) throw Error('Permission denied');
    const context = Object.freeze({
        ...authorized,
        permissions: Object.freeze([...authorized.permissions]),
        requestId,
    });
    let transition = parsed.data;
    // NEXT carries the data its rules read, so the server picks the destination itself and
    // rejects a different browser proposal (ADR-045). Other actions are checked by the backend.
    if (transition.action === 'NEXT' && transition.data) {
        const expected = await expectedRegistrationNext(context, transition.data);
        if (transition.requestedScreenId !== undefined && transition.requestedScreenId !== expected)
            return { rejected: true } as const;
        transition = { ...transition, requestedScreenId: expected };
    }
    let committed;
    try {
        committed = await workflowService.executionDomain(context, transition);
    } catch (error) {
        // A validation rejection is definitive for a new request, not an earlier uncertain write.
        if ((error instanceof RequestError || error instanceof ApiError) && error.status === 400)
            return { rejected: true } as const;
        throw error;
    }
    const { workflowId, version, screenId, receiptId, model } = committed;
    const screen = await resolveApplicationScreen(context, screenId);
    return {
        workflowId,
        version,
        screenId,
        receiptId,
        model,
        // Only the destination screen's next-screen lists travel to the browser (ADR-045).
        next: screenNext(screen.screenActions),
        view: composeApplicationScreen(screen),
    };
}
