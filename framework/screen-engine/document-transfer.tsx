'use client';
import { useRef, useState } from 'react';
import { Alert, Button, LinearProgress, Stack } from '@mui/material';
import { FilePicker } from '#framework/design-system/index.tsx';
import { ActionRegion, awaitAbortable, useScreenActions } from './screen-actions';

export type DocumentReference = Readonly<{ id: string; name: string }>;
export type DocumentService = Readonly<{
    upload: (
        file: File,
        signal: AbortSignal,
        progress: (percent: number) => void,
    ) => Promise<DocumentReference>;
    download: (id: string, signal: AbortSignal) => Promise<Blob>;
    /** True only when the service has reconciled the uncertain operation. */
    reconcileUpload: (file: File, signal: AbortSignal) => Promise<boolean>;
}>;

function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    try {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        document.body.append(anchor);
        try {
            anchor.click();
        } finally {
            anchor.remove();
        }
    } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}

/** The caller owns validated document metadata; no browser storage or implicit write retry. */
export function DocumentTransfer({
    service,
    documents,
    onUploaded,
    accept,
    maxBytes,
}: {
    service: DocumentService;
    documents: readonly DocumentReference[];
    onUploaded: (reference: DocumentReference) => void;
    accept: readonly string[];
    maxBytes: number;
}) {
    const [files, setFiles] = useState<File[]>([]);
    const [progress, setProgress] = useState(0);
    const [uncertain, setUncertain] = useState(false);
    const uploadController = useRef<AbortController | null>(null);
    const selected = useRef<DocumentReference | null>(null);
    const file = files[0];
    const actions = useScreenActions({
        UPLOAD: {
            loading: { type: 'section', target: 'documents' },
            async execute(signal) {
                if (!file || uncertain) throw Error('Document upload not ready');
                const controller = new AbortController();
                uploadController.current = controller;
                const combined = AbortSignal.any([signal, controller.signal]);
                setProgress(0);
                try {
                    const reference = await awaitAbortable(
                        service.upload(file, combined, (value) => {
                            if (!combined.aborted && Number.isFinite(value))
                                setProgress(Math.min(100, Math.max(0, value)));
                        }),
                        combined,
                    );
                    combined.throwIfAborted();
                    if (!reference.id.trim() || !reference.name.trim())
                        throw Error('Invalid document acknowledgement');
                    onUploaded(reference);
                    setFiles([]);
                } catch (error) {
                    if (!signal.aborted) setUncertain(true);
                    throw error;
                } finally {
                    uploadController.current = null;
                }
            },
        },
        DOWNLOAD: {
            loading: { type: 'section', target: 'documents' },
            async execute(signal) {
                const reference = selected.current;
                if (!reference) throw Error('Select a document');
                const blob = await service.download(reference.id, signal);
                signal.throwIfAborted();
                saveBlob(blob, reference.name);
            },
        },
        RECONCILE: {
            loading: { type: 'section', target: 'documents' },
            async execute(signal) {
                if (!file || !(await service.reconcileUpload(file, signal)))
                    throw Error('Upload is still unresolved');
                signal.throwIfAborted();
                setUncertain(false);
                setFiles([]);
            },
        },
    });
    const uploading = actions.state.status === 'executing' && actions.state.action === 'UPLOAD';
    return (
        <ActionRegion busy={actions.busy} label="Processing document">
            <Stack spacing={2}>
                <FilePicker
                    label="Select document"
                    files={files}
                    onChange={setFiles}
                    accept={accept}
                    maxBytes={maxBytes}
                    maxFiles={1}
                    disabled={actions.busy || uncertain}
                />
                <Button
                    disabled={!file || actions.busy || uncertain}
                    onClick={() => void actions.run('UPLOAD')}
                >
                    Upload
                </Button>
                {uploading && (
                    <>
                        <LinearProgress
                            variant="determinate"
                            value={progress}
                            aria-label="Upload progress"
                        />
                        <Button onClick={() => uploadController.current?.abort()}>
                            Cancel upload
                        </Button>
                    </>
                )}
                {uncertain && (
                    <Alert severity="warning">
                        Upload outcome unknown. Reconcile before uploading again.
                        <Button
                            disabled={actions.busy}
                            onClick={() => void actions.run('RECONCILE')}
                        >
                            Reconcile upload
                        </Button>
                    </Alert>
                )}
                {actions.state.status === 'error' && (
                    <Alert severity="error">Document operation did not complete.</Alert>
                )}
                {documents.map((reference) => (
                    <Button
                        key={reference.id}
                        disabled={actions.busy}
                        onClick={() => {
                            if (actions.isExecuting()) return;
                            selected.current = reference;
                            void actions.run('DOWNLOAD');
                        }}
                    >
                        Download {reference.name}
                    </Button>
                ))}
            </Stack>
        </ActionRegion>
    );
}
