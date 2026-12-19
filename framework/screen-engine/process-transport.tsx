'use client';
import { useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { SESSION_EXPIRED_EVENT } from '#framework/contracts/index.ts';
import { validateCommittedDestination } from './workflow-transition';

/** One step of any business process, as the browser proposes it (ADR-047). */
export type ProcessRequest = Readonly<{
    workflowId: string;
    version: number;
    action: string;
    data?: unknown;
    requestedScreenId?: string;
}>;
type Acknowledgement = {
    workflowId: string;
    version: number;
    screenId: string;
    receiptId?: string | null;
};
/** What the server committed for one step: its acknowledgement, view and next-screen lists. */
export type CommittedStep<Ack, Next> = Readonly<{
    acknowledgement: Ack;
    view: ReactNode;
    next: Next;
}>;

/**
 * Process-independent transport for committed steps: one write at a time, versioned checkpoint,
 * exact replay of a lost write, rejection and session-expiry handling, and schema-checked
 * acknowledgements. Business state (which screen, which snapshot) stays with the owning process.
 */
export function useProcessTransport<
    Request extends ProcessRequest,
    Ack extends Acknowledgement,
    Next,
>({
    initial,
    transitionAction,
    parseAcknowledgement,
    parseNext,
    onStarted,
}: {
    initial?: Readonly<{ workflowId: string; version: number }>;
    transitionAction: (request: Request) => Promise<unknown>;
    parseAcknowledgement: (value: unknown) => Ack;
    parseNext: (value: unknown) => Next;
    /** Called with the new instance id before its first write, and without one if it is dropped. */
    onStarted?: (workflowId?: string) => void;
}) {
    const checkpoint = useRef(
        initial ? { id: initial.workflowId, version: initial.version } : undefined,
    );
    const pending = useRef<Request | undefined>(undefined);
    const retryOperation = useRef<(() => Promise<unknown>) | undefined>(undefined);
    const saving = useRef(false);
    const [uncertain, setUncertain] = useState(false);
    const [retrying, setRetrying] = useState(false);

    /** Send one step; `accept` checks the committed result against the process state. */
    async function send<Result>(
        step: Omit<Request, 'workflowId' | 'version'>,
        accept: (committed: CommittedStep<Ack, Next>) => Result,
        { requireReceipt = false }: { requireReceipt?: boolean } = {},
    ): Promise<Result> {
        if (saving.current) throw Error('Workflow transition already executing');
        saving.current = true;
        const current = (checkpoint.current ??= { id: crypto.randomUUID(), version: 0 });
        const request = { ...step, workflowId: current.id, version: current.version } as Request;
        const replay = pending.current !== undefined;
        const drop = () => {
            if (replay) return;
            pending.current = undefined;
            retryOperation.current = undefined;
            if (current.version === 0) onStarted?.();
        };
        try {
            if (pending.current && JSON.stringify(request) !== JSON.stringify(pending.current))
                throw Error('Resolve the pending workflow operation before changing it');
            const exact = (pending.current ??= structuredClone(request));
            // Preserve only the opaque ID even if the first write's response is lost.
            if (current.version === 0) onStarted?.(current.id);
            const response = await transitionAction(exact);
            if (isFlag(response, 'rejected')) {
                drop();
                throw Error('Workflow validation rejected');
            }
            if (isFlag(response, 'sessionExpired')) {
                drop();
                window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
                throw Error('Session expired');
            }
            if (
                !response ||
                typeof response !== 'object' ||
                !('view' in response) ||
                !response.view
            )
                throw Error('Missing server-composed view');
            const { view, next, ...rest } = response as { view: ReactNode; next: unknown };
            const acknowledgement = parseAcknowledgement(rest);
            // A malformed list is treated like a malformed acknowledgement: warning and retry.
            const destinationNext = parseNext(next);
            validateCommittedDestination(acknowledgement, {
                workflowId: current.id,
                version: current.version,
                targets: request.requestedScreenId ? [request.requestedScreenId] : [],
                requireReceipt,
            });
            const result = accept({ acknowledgement, view, next: destinationNext });
            checkpoint.current = { id: current.id, version: acknowledgement.version };
            pending.current = undefined;
            retryOperation.current = undefined;
            setUncertain(false);
            return result;
        } catch (error) {
            setUncertain(Boolean(pending.current));
            throw error;
        } finally {
            saving.current = false;
        }
    }

    /** Remember how to repeat the operation that is about to start, unless one is pending. */
    function rememberRetry(operation: () => Promise<unknown>) {
        if (!pending.current) retryOperation.current = operation;
    }

    async function retry() {
        setRetrying(true);
        try {
            await retryOperation.current?.();
        } catch {
            /* preserve the original pending operation */
        } finally {
            setRetrying(false);
        }
    }

    return { send, rememberRetry, retry, uncertain, retrying };
}

function isFlag(response: unknown, flag: 'rejected' | 'sessionExpired') {
    return (
        Boolean(response) &&
        typeof response === 'object' &&
        flag in (response as object) &&
        (response as Record<string, unknown>)[flag] === true
    );
}

/** The retry warning and the inert current view while a write's outcome is unknown. */
export function ProcessRetryNotice({
    uncertain,
    retrying,
    onRetry,
    children,
}: {
    uncertain: boolean;
    retrying: boolean;
    onRetry: () => void;
    children: ReactNode;
}) {
    return (
        <>
            {uncertain && (
                <Alert
                    severity="warning"
                    action={
                        <Button color="inherit" disabled={retrying} onClick={onRetry}>
                            Retry saved operation
                        </Button>
                    }
                >
                    The previous operation may have been saved. Retry the original operation without
                    changing it. Reopening this workflow URL retrieves the last committed progress,
                    but unsaved edits and the pending retry payload are lost.
                </Alert>
            )}
            <Box inert={uncertain}>{children}</Box>
        </>
    );
}
