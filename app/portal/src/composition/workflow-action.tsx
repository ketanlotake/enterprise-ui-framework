'use server';
import { headers } from 'next/headers';
import { ApiError, workflowTransitionSchema } from '#app/data-access/index.ts';
import {
    can,
    isProcessId,
    resolveProcessScreen,
    type Permission,
    type ProcessId,
} from '#app/configuration/index.ts';
import { createRequestContext, RequestError } from '#framework/request-pipeline/index.ts';
import { resolveAuthorizedContext } from '../access/context';
import { processService } from '../api/services';
import { composeApplicationScreen } from '#app/processes/application/client/entries.server.tsx';

/** What each process needs from the portal: its permission and its server view composer. */
const processes = Object.freeze({
    application: Object.freeze({
        permission: 'application:create',
        compose: composeApplicationScreen,
    }),
} satisfies Record<
    ProcessId,
    { permission: Permission; compose: typeof composeApplicationScreen }
>);

/**
 * Single POST for one step of any process: authorization, durable transition, configuration and
 * the RSC view (ADR-047). The process id is bound by the server entry, and checked again here.
 */
export async function advanceProcess(
    processId: string,
    tenant: string,
    product: string,
    input: unknown,
) {
    if (!isProcessId(processId)) throw Error('Unknown process');
    const { permission, compose } = processes[processId];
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
    if (!can(authorized, permission)) throw Error('Permission denied');
    const context = createRequestContext(authorized, requestId);
    let committed;
    try {
        // The service validates the data and, for NEXT, picks the destination (ADR-045).
        committed = await processService.executionDomain(context, {
            processId,
            transition: parsed.data,
        });
    } catch (error) {
        // A validation rejection is definitive for a new request, not an earlier uncertain write.
        if ((error instanceof RequestError || error instanceof ApiError) && error.status === 400)
            return { rejected: true } as const;
        throw error;
    }
    const { workflowId, version, screenId, receiptId, model } = committed;
    const screen = await resolveProcessScreen(context, processId, screenId);
    return {
        workflowId,
        version,
        screenId,
        receiptId,
        model,
        // Only the destination screen's next-screen lists travel to the browser (ADR-045).
        next: screen.next,
        view: compose(screen),
    };
}
