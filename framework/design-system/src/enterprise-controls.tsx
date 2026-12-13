'use client';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Drawer,
    Paper,
    Snackbar,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TablePagination,
    TableRow,
    TableSortLabel,
    Typography,
} from '@mui/material';

/** Controlled UI only: callers own pending state, validation and business actions. */
export function ConfirmationDialog({
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    busy = false,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    message: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const id = useId();
    return (
        <Dialog
            open={open}
            aria-labelledby={id}
            onClose={busy ? undefined : onCancel}
            disableEscapeKeyDown={busy}
        >
            <DialogTitle id={id}>{title}</DialogTitle>
            <DialogContent>{message}</DialogContent>
            <DialogActions>
                <Button type="button" onClick={onCancel} disabled={busy}>
                    {cancelLabel}
                </Button>
                <Button type="button" variant="contained" onClick={onConfirm} disabled={busy}>
                    {confirmLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}

export function ModalForm({
    open,
    title,
    children,
    submitLabel = 'Save',
    cancelLabel = 'Cancel',
    busy = false,
    onSubmit,
    onCancel,
}: {
    open: boolean;
    title: string;
    children: ReactNode;
    submitLabel?: string;
    cancelLabel?: string;
    busy?: boolean;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancel: () => void;
}) {
    const id = useId();
    return (
        <Dialog
            open={open}
            aria-labelledby={id}
            fullWidth
            maxWidth="sm"
            onClose={busy ? undefined : onCancel}
            disableEscapeKeyDown={busy}
        >
            <DialogTitle id={id}>{title}</DialogTitle>
            <Box
                component="form"
                onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    if (!busy) onSubmit(event);
                }}
            >
                <DialogContent>{children}</DialogContent>
                <DialogActions>
                    <Button type="button" onClick={onCancel} disabled={busy}>
                        {cancelLabel}
                    </Button>
                    <Button type="submit" variant="contained" disabled={busy}>
                        {submitLabel}
                    </Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
}

export function SideDrawer({
    open,
    title,
    children,
    onClose,
    anchor = 'right',
    closeLabel = 'Close',
}: {
    open: boolean;
    title: string;
    children: ReactNode;
    onClose: () => void;
    anchor?: 'left' | 'right';
    closeLabel?: string;
}) {
    const id = useId();
    return (
        <Drawer
            open={open}
            anchor={anchor}
            onClose={onClose}
            slotProps={{
                paper: {
                    role: 'dialog',
                    'aria-modal': true,
                    'aria-labelledby': id,
                    sx: { width: { xs: '100%', sm: 440 }, maxWidth: '100%' },
                },
            }}
        >
            <Stack spacing={2} sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography id={id} component="h2" variant="h6">
                        {title}
                    </Typography>
                    <Button type="button" onClick={onClose}>
                        {closeLabel}
                    </Button>
                </Stack>
                {children}
            </Stack>
        </Drawer>
    );
}

export function AppNotification({
    open,
    message,
    severity = 'info',
    durationMs,
    onClose,
}: {
    open: boolean;
    message: ReactNode;
    severity?: 'success' | 'info' | 'warning' | 'error';
    durationMs?: number;
    onClose: () => void;
}) {
    return (
        <Snackbar
            open={open}
            autoHideDuration={
                durationMs ?? (severity === 'error' || severity === 'warning' ? null : 5000)
            }
            onClose={(_, reason) => {
                if (reason !== 'clickaway') onClose();
            }}
        >
            <Alert severity={severity} onClose={onClose}>
                {message}
            </Alert>
        </Snackbar>
    );
}

export function EmptyState({ message, action }: { message: ReactNode; action?: ReactNode }) {
    return (
        <Stack spacing={1} alignItems="center" sx={{ p: 3, textAlign: 'center' }}>
            <Box>{message}</Box>
            {action}
        </Stack>
    );
}

export type TableColumn<Row> = {
    id: string;
    label: ReactNode;
    render: (row: Row) => ReactNode;
    sortable?: boolean;
    align?: 'left' | 'center' | 'right';
};
export type TableSort = { columnId: string; direction: 'asc' | 'desc' };
export type TablePage = {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    pageSizeOptions?: readonly number[];
    onPageSizeChange?: (pageSize: number) => void;
};
/** Rows are already scoped, sorted and paged by the owner. This never fetches or mutates data. */
export function EnterpriseTable<Row>({
    label,
    columns,
    rows,
    rowId,
    sort,
    onSortChange,
    pagination,
    busy = false,
    empty = 'No records available.',
}: {
    label: string;
    columns: readonly TableColumn<Row>[];
    rows: readonly Row[];
    rowId: (row: Row) => string;
    sort?: TableSort;
    onSortChange?: (sort: TableSort) => void;
    pagination?: TablePage;
    busy?: boolean;
    empty?: ReactNode;
}) {
    return (
        <Box aria-busy={busy}>
            <TableContainer component={Paper} variant="outlined">
                <Table aria-label={label} size="small">
                    <TableHead>
                        <TableRow>
                            {columns.map((column) => {
                                const active = sort?.columnId === column.id;
                                const direction = active && sort ? sort.direction : 'asc';
                                return (
                                    <TableCell
                                        key={column.id}
                                        scope="col"
                                        align={column.align}
                                        sortDirection={active ? direction : false}
                                    >
                                        {column.sortable && onSortChange ? (
                                            <TableSortLabel
                                                active={active}
                                                direction={direction}
                                                disabled={busy}
                                                onClick={() =>
                                                    onSortChange({
                                                        columnId: column.id,
                                                        direction:
                                                            active && direction === 'asc'
                                                                ? 'desc'
                                                                : 'asc',
                                                    })
                                                }
                                            >
                                                {column.label}
                                            </TableSortLabel>
                                        ) : (
                                            column.label
                                        )}
                                    </TableCell>
                                );
                            })}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={rowId(row)}>
                                {columns.map((column) => (
                                    <TableCell key={column.id} align={column.align}>
                                        {column.render(row)}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                        {!rows.length && (
                            <TableRow>
                                <TableCell colSpan={Math.max(1, columns.length)}>
                                    {busy ? 'Loading…' : <EmptyState message={empty} />}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            {pagination && (
                <TablePagination
                    component="div"
                    count={pagination.total}
                    page={pagination.page}
                    rowsPerPage={pagination.pageSize}
                    rowsPerPageOptions={
                        pagination.onPageSizeChange
                            ? [...(pagination.pageSizeOptions ?? [10, 25, 50])]
                            : []
                    }
                    onPageChange={(_, page) => pagination.onPageChange(page)}
                    onRowsPerPageChange={(event) =>
                        pagination.onPageSizeChange?.(Number(event.target.value))
                    }
                    disabled={busy}
                />
            )}
        </Box>
    );
}

function matchesFile(file: File, accept: readonly string[]) {
    return (
        !accept.length ||
        accept.some((value) => {
            const rule = value.toLowerCase().trim();
            return rule.startsWith('.')
                ? file.name.toLowerCase().endsWith(rule)
                : rule.endsWith('/*')
                  ? file.type.toLowerCase().startsWith(rule.slice(0, -1))
                  : file.type.toLowerCase() === rule;
        })
    );
}

/** Local file selection only. Revalidate type/content/size and authorization on the server before upload. */
export function FilePicker({
    label,
    files,
    onChange,
    maxFiles,
    maxBytes,
    accept = [],
    disabled = false,
    removeLabel = 'Remove',
    onPreview,
}: {
    label: string;
    files: readonly File[];
    onChange: (files: File[]) => void;
    maxFiles: number;
    maxBytes: number;
    accept?: readonly string[];
    disabled?: boolean;
    removeLabel?: string;
    onPreview?: (file: File) => void;
}) {
    const id = useId();
    const [error, setError] = useState('');
    function add(selected: File[]) {
        if (!selected.length) return;
        if (files.length + selected.length > maxFiles) {
            setError('Too many files selected.');
            return;
        }
        if (selected.some((file) => file.size > maxBytes)) {
            setError('A file exceeds the allowed size.');
            return;
        }
        if (selected.some((file) => !matchesFile(file, accept))) {
            setError('A file type is not allowed.');
            return;
        }
        setError('');
        onChange([...files, ...selected]);
    }
    return (
        <Stack spacing={1}>
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                type="file"
                multiple={maxFiles > 1}
                accept={accept.join(',')}
                disabled={disabled}
                aria-describedby={error ? id + '-error' : undefined}
                onChange={(event) => {
                    add(Array.from(event.target.files ?? []));
                    event.target.value = '';
                }}
            />
            {error && (
                <Alert id={id + '-error'} severity="error">
                    {error}
                </Alert>
            )}
            <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2 }}>
                {files.map((file, index) => (
                    <Box component="li" key={index + '-' + file.name}>
                        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
                            <Typography sx={{ overflowWrap: 'anywhere' }}>
                                {file.name} ({file.size} bytes)
                            </Typography>
                            {onPreview && (
                                <Button type="button" onClick={() => onPreview(file)}>
                                    Preview
                                </Button>
                            )}
                            <Button
                                type="button"
                                disabled={disabled}
                                aria-label={removeLabel + ' ' + file.name}
                                onClick={() => {
                                    setError('');
                                    onChange(files.filter((_, i) => i !== index));
                                }}
                            >
                                {removeLabel}
                            </Button>
                        </Stack>
                    </Box>
                ))}
            </Stack>
        </Stack>
    );
}

const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
/** Raster preview only: no HTML, SVG, PDF or remote URL embedding. URL lifetime is tied to the file. */
export function LocalImagePreview({ file, alt }: { file: File; alt: string }) {
    const ref = useRef<HTMLImageElement>(null);
    const supported = imageTypes.has(file.type);
    useEffect(() => {
        const image = ref.current;
        if (!supported || !image) return;
        const url = URL.createObjectURL(file);
        image.src = url;
        return () => {
            image.removeAttribute('src');
            URL.revokeObjectURL(url);
        };
    }, [file, supported]);
    return supported ? (
        <Box
            component="img"
            ref={ref}
            alt={alt}
            sx={{ display: 'block', maxWidth: '100%', maxHeight: 480, objectFit: 'contain' }}
        />
    ) : (
        <EmptyState message="Preview is not available for this file type." />
    );
}

/** Guard browser unload and same-tab anchor navigation while the mounted form is dirty. */
export function useUnsavedChangesWarning(dirty: boolean) {
    useEffect(() => {
        if (!dirty) return;
        function warn(event: BeforeUnloadEvent) {
            event.preventDefault();
            event.returnValue = '';
        }
        function beforeLeave(event: MouseEvent) {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const anchor =
                event.target instanceof Element ? event.target.closest('a[href]') : null;
            if (!(anchor instanceof HTMLAnchorElement)) return;
            if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download'))
                return;
            const destination = new URL(anchor.href, window.location.href);
            if (
                destination.origin !== window.location.origin ||
                (destination.pathname === window.location.pathname &&
                    destination.search === window.location.search)
            )
                return;
            if (!window.confirm('Leave this screen and discard unsaved changes?')) {
                event.preventDefault();
                event.stopPropagation();
            }
        }
        window.addEventListener('beforeunload', warn);
        document.addEventListener('click', beforeLeave, true);
        return () => {
            window.removeEventListener('beforeunload', warn);
            document.removeEventListener('click', beforeLeave, true);
        };
    }, [dirty]);
}

/** Render only after the session owner determines expiration. No authentication or token handling here. */
export function SessionExpiredDialog({
    open,
    title = 'Session expired',
    message = 'Sign in again to continue.',
    signInLabel = 'Sign in',
    onSignIn,
}: {
    open: boolean;
    title?: string;
    message?: ReactNode;
    signInLabel?: string;
    onSignIn: () => void;
}) {
    const id = useId();
    return (
        <Dialog open={open} aria-labelledby={id} disableEscapeKeyDown>
            <DialogTitle id={id}>{title}</DialogTitle>
            <DialogContent>{message}</DialogContent>
            <DialogActions>
                <Button variant="contained" type="button" onClick={onSignIn}>
                    {signInLabel}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
