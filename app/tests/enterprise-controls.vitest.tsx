import { test, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
    ConfirmationDialog,
    ModalForm,
    SideDrawer,
    AppNotification,
    EmptyState,
    EnterpriseTable,
    FilePicker,
    LocalImagePreview,
    useUnsavedChangesWarning,
    SessionExpiredDialog,
} from '#framework/design-system/index.tsx';

test('confirmation is controlled and prevents conflicting actions while busy', () => {
    const onConfirm = vi.fn(),
        onCancel = vi.fn();
    const props = {
        open: true,
        title: 'Confirm change',
        message: 'Review the change',
        onConfirm,
        onCancel,
    };
    const view = render(<ConfirmationDialog {...props} busy />);
    expect(screen.getByRole('dialog', { name: 'Confirm change' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    view.rerender(<ConfirmationDialog {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
});

test('modal form delegates the submit and cancel; drawer delegates close', () => {
    const submit = vi.fn(),
        cancel = vi.fn();
    const view = render(
        <ModalForm open title="Edit item" onSubmit={submit} onCancel={cancel}>
            <label>
                Value <input required defaultValue="Sample" />
            </label>
        </ModalForm>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(submit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    view.unmount();
    render(
        <SideDrawer open title="Details" onClose={cancel}>
            <p>Content</p>
        </SideDrawer>,
    );
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(cancel).toHaveBeenCalledTimes(2);
});

test('notification, empty state and session dialog display caller content and actions', () => {
    const close = vi.fn(),
        signIn = vi.fn();
    const view = render(
        <>
            <AppNotification open message="Example failure" severity="error" onClose={close} />
            <EmptyState message="No results" />
        </>,
    );
    expect(screen.getByText('Example failure')).toBeVisible();
    expect(screen.getByText('No results')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(close).toHaveBeenCalledTimes(1);
    view.unmount();
    render(<SessionExpiredDialog open onSignIn={signIn} />);
    expect(screen.getByRole('dialog', { name: 'Session expired' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(signIn).toHaveBeenCalledTimes(1);
});

test('table emits sorting and paging requests without modifying caller rows', () => {
    const onSortChange = vi.fn(),
        onPageChange = vi.fn();
    const rows = [
        { id: '2', name: 'B' },
        { id: '1', name: 'A' },
    ];
    render(
        <EnterpriseTable
            label="Records"
            rows={rows}
            rowId={(row) => row.id}
            columns={[{ id: 'name', label: 'Name', sortable: true, render: (row) => row.name }]}
            sort={{ columnId: 'name', direction: 'asc' }}
            onSortChange={onSortChange}
            pagination={{ page: 0, pageSize: 2, total: 6, onPageChange }}
        />,
    );
    expect(screen.getByRole('table', { name: 'Records' })).toBeVisible();
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['B', 'A']);
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledWith({ columnId: 'name', direction: 'desc' });
    fireEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(rows.map((row) => row.id)).toEqual(['2', '1']);
});

test('file picker rejects unsupported, oversized and excess files without partial additions', () => {
    const onChange = vi.fn();
    const file = new File(['ok'], 'sample.png', { type: 'image/png' });
    const props = {
        label: 'Attach',
        files: [] as File[],
        onChange,
        maxFiles: 1,
        maxBytes: 4,
        accept: ['image/png'],
    };
    const view = render(<FilePicker {...props} />);
    const input = screen.getByLabelText('Attach');
    fireEvent.change(input, {
        target: { files: [new File(['x'], 'sample.html', { type: 'text/html' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('type is not allowed');
    fireEvent.change(input, {
        target: { files: [new File(['12345'], 'large.png', { type: 'image/png' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('exceeds');
    fireEvent.change(input, { target: { files: [file, file] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Too many');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { files: [file] } });
    expect(onChange).toHaveBeenCalledWith([file]);
    view.rerender(<FilePicker {...props} files={[file]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove sample.png' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
});

test('local preview rejects active document types without object URL creation', () => {
    render(
        <LocalImagePreview
            file={new File(['<svg/>'], 'sample.svg', { type: 'image/svg+xml' })}
            alt="Preview"
        />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/Preview is not available/)).toBeVisible();
});

test('unsaved changes browser warning is removed when clean or unmounted', () => {
    function Form({ dirty }: { dirty: boolean }) {
        useUnsavedChangesWarning(dirty);
        return null;
    }
    const view = render(<Form dirty />);
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    view.rerender(<Form dirty={false} />);
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    view.rerender(<Form dirty />);
    view.unmount();
    const unmounted = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unmounted);
    expect(unmounted.defaultPrevented).toBe(false);
});

test('dirty same-tab navigation can be declined without losing the mounted form', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    function Form({ dirty }: { dirty: boolean }) {
        useUnsavedChangesWarning(dirty);
        return <a href="/other-page">Leave form</a>;
    }
    const view = render(<Form dirty />);
    expect(fireEvent.click(screen.getByRole('link', { name: 'Leave form' }))).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    view.rerender(<Form dirty={false} />);
    fireEvent.click(screen.getByRole('link', { name: 'Leave form' }), { ctrlKey: true });
    expect(confirm).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
});
