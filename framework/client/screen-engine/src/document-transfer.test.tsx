import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { useState } from 'react';
import {
    DocumentTransfer,
    type DocumentReference,
    type DocumentService,
} from './document-transfer';

test('validated upload updates the document list through an injected service', async () => {
    const upload = vi.fn(async (file: File) => ({ id: 'sample', name: file.name }));
    const service: DocumentService = {
        upload,
        download: async () => new Blob(['sample']),
        reconcileUpload: async () => true,
    };
    function Example() {
        const [documents, setDocuments] = useState<DocumentReference[]>([]);
        return (
            <DocumentTransfer
                service={service}
                documents={documents}
                onUploaded={(reference) => setDocuments((old) => [...old, reference])}
                accept={['text/plain']}
                maxBytes={1024}
            />
        );
    }
    render(<Example />);
    const file = new File(['sample'], 'sample.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('Select document'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(await screen.findByRole('button', { name: 'Download sample.txt' })).toBeVisible();
    expect(upload).toHaveBeenCalledTimes(1);
});

test('an uncertain upload cannot be retried before service reconciliation', async () => {
    const service: DocumentService = {
        upload: async () => {
            throw Error('Unavailable');
        },
        download: async () => new Blob(),
        reconcileUpload: async () => true,
    };
    render(
        <DocumentTransfer
            service={service}
            documents={[]}
            onUploaded={vi.fn()}
            accept={['text/plain']}
            maxBytes={1024}
        />,
    );
    fireEvent.change(screen.getByLabelText('Select document'), {
        target: { files: [new File(['x'], 'sample.txt', { type: 'text/plain' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(
        await screen.findByText('Upload outcome unknown. Reconcile before uploading again.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Upload', exact: true })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reconcile upload' }));
    await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Reconcile upload' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'Upload', exact: true })).toBeDisabled();
});
