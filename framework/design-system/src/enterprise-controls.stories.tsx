// Input: Example enterprise control props and interactions.
// Flow: Declare Storybook examples for shared controls.
// Output: Interactive enterprise control stories.

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Stack } from '@mui/material';
import {
    ConfirmationDialog,
    ModalForm,
    SideDrawer,
    AppNotification,
    EmptyState,
    EnterpriseTable,
    FilePicker,
    LocalImagePreview,
    SessionExpiredDialog,
    type TableSort,
} from './enterprise-controls';
const meta = { title: 'Framework/Enterprise controls' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Overlays() {
    const [active, setActive] = useState<
        'confirmation' | 'form' | 'drawer' | 'notification' | 'session' | null
    >(null);
    const close = () => setActive(null);
    return (
        <Stack spacing={2} alignItems="start">
            <Button onClick={() => setActive('confirmation')}>Open confirmation</Button>
            <Button onClick={() => setActive('form')}>Open modal form</Button>
            <Button onClick={() => setActive('drawer')}>Open drawer</Button>
            <Button onClick={() => setActive('notification')}>Show notification</Button>
            <Button onClick={() => setActive('session')}>Show session message</Button>
            <ConfirmationDialog
                open={active === 'confirmation'}
                title="Confirm change"
                message="This is a sample action."
                onConfirm={close}
                onCancel={close}
            />
            <ModalForm
                open={active === 'form'}
                title="Edit sample"
                onSubmit={close}
                onCancel={close}
            >
                <label>
                    Sample value <input required />
                </label>
            </ModalForm>
            <SideDrawer open={active === 'drawer'} title="Details" onClose={close}>
                <p>Sample detail content</p>
            </SideDrawer>
            <AppNotification
                open={active === 'notification'}
                message="Sample notification"
                severity="success"
                onClose={close}
            />
            <SessionExpiredDialog
                open={active === 'session'}
                message="Preview only. No authentication request is made."
                onSignIn={close}
            />
        </Stack>
    );
}
export const DialogsAndNotifications: Story = { render: () => <Overlays /> };

const records = [
    { id: '1', name: 'Example A' },
    { id: '2', name: 'Example B' },
    { id: '3', name: 'Example C' },
];
function TableExample() {
    const [sort, setSort] = useState<TableSort>({ columnId: 'name', direction: 'asc' });
    const [page, setPage] = useState(0);
    const ordered = [...records].sort(
        (a, b) => a.name.localeCompare(b.name) * (sort.direction === 'asc' ? 1 : -1),
    );
    return (
        <EnterpriseTable
            label="Example records"
            rows={ordered.slice(page * 2, page * 2 + 2)}
            rowId={(row) => row.id}
            columns={[{ id: 'name', label: 'Name', sortable: true, render: (row) => row.name }]}
            sort={sort}
            onSortChange={(value) => {
                setSort(value);
                setPage(0);
            }}
            pagination={{ page, pageSize: 2, total: records.length, onPageChange: setPage }}
        />
    );
}
export const TableExampleStory: Story = { render: () => <TableExample /> };

function Files() {
    const [files, setFiles] = useState<File[]>([]);
    const [preview, setPreview] = useState<File | null>(null);
    return (
        <Stack spacing={2}>
            <p>Local raster images only; nothing is uploaded.</p>
            <FilePicker
                label="Choose images"
                files={files}
                onChange={(next) => {
                    setFiles(next);
                    if (preview && !next.includes(preview)) setPreview(null);
                }}
                maxFiles={3}
                maxBytes={5 * 1024 * 1024}
                accept={['image/png', 'image/jpeg', 'image/webp', 'image/gif']}
                onPreview={setPreview}
            />
            {preview && <LocalImagePreview file={preview} alt={preview.name} />}
        </Stack>
    );
}
export const FilesAndPreview: Story = { render: () => <Files /> };
export const Empty: Story = {
    render: () => <EmptyState message="No results match your filters." />,
};
