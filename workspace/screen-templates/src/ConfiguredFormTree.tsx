'use client';
import { Controller, useFormContext } from 'react-hook-form';
import { Box, InputAdornment, MenuItem, Stack, Typography } from '@mui/material';
import {
    AppButton,
    AppField,
    ConfiguredOrder,
    useComponentPresentation,
} from '@framework/design-system';
import type { ConfiguredComponent, ConfiguredField } from '@framework/configuration';
import { WorkflowSection } from './WorkflowLayout';

type FormTreeBindings = {
    units?: Readonly<Record<string, string | undefined>>;
    runAction?: (id: string) => void;
    disabledActions?: readonly string[];
};

function ConfiguredFieldRenderer({
    node,
    units,
    runAction,
    disabledActions,
}: { node: ConfiguredField } & FormTreeBindings) {
    const { control } = useFormContext();
    const presentation = useComponentPresentation(node.id);
    const unit = units?.[node.id] ?? node.unit;
    const adornment = unit ? <InputAdornment position="end">{unit}</InputAdornment> : undefined;
    const fieldElement = (
        <Controller
            name={node.name}
            control={control}
            render={({ field, fieldState }) => {
                const { ref, ...binding } = field;
                const options = node.options?.filter(
                    ([value]) =>
                        presentation?.options ||
                        !node.defaultOptions ||
                        node.defaultOptions.includes(value) ||
                        field.value === value,
                );
                return (
                    <AppField
                        {...binding}
                        inputRef={ref}
                        value={field.value ?? ''}
                        configId={node.id}
                        label={node.label}
                        type={node.input ?? 'text'}
                        required={node.required}
                        disabled={node.disabled}
                        select={!!node.options}
                        error={!!fieldState.error}
                        helperText={fieldState.error?.message}
                        slotProps={{
                            ...(node.input === 'date' ? { inputLabel: { shrink: true } } : {}),
                            ...(unit ? { input: { endAdornment: adornment } } : {}),
                            ...(node.inputMode ? { htmlInput: { inputMode: node.inputMode } } : {}),
                        }}
                    >
                        {options?.map(([value, label]) => (
                            <MenuItem key={value} value={value}>
                                {label}
                            </MenuItem>
                        ))}
                    </AppField>
                );
            }}
        />
    );
    const button = node.button;
    if (!button) return fieldElement;
    const actionButton = (
        <AppButton
            configId={button.id}
            configurableVisibility
            type="button"
            variant="outlined"
            disabled={
                button.disabled ||
                !button.action ||
                !runAction ||
                disabledActions?.includes(button.action)
            }
            onClick={() => {
                if (button.action) runAction?.(button.action);
            }}
        >
            {button.label}
        </AppButton>
    );
    return button.placement === 'below' ? (
        <Stack spacing={1.25} alignItems="flex-start">
            {fieldElement}
            {actionButton}
        </Stack>
    ) : (
        <Box
            sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1,
                alignItems: 'flex-start',
                minWidth: 0,
                '& > .MuiFormControl-root': { flex: '1 1 220px', minWidth: 0 },
                '& > button': {
                    flex: '0 1 auto',
                    minHeight: 40,
                    maxWidth: '100%',
                    whiteSpace: 'normal',
                },
            }}
        >
            {fieldElement}
            {actionButton}
        </Box>
    );
}

function ConfiguredNodeRenderer({
    node,
    ...bindings
}: { node: ConfiguredComponent } & FormTreeBindings) {
    const presentation = useComponentPresentation(node.id);
    if (node.type === 'group') {
        const columns = presentation?.columns === 2 ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)';
        return (
            <WorkflowSection configId={node.id} title={node.label} icon="shield">
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: 'minmax(0,1fr)', sm: columns },
                        gap: 2,
                        alignItems: 'start',
                    }}
                >
                    <ConfiguredFormTree nodes={node.children} {...bindings} />
                </Box>
            </WorkflowSection>
        );
    }
    return (
        <Box sx={{ minWidth: 0, gridColumn: node.wide ? '1 / -1' : undefined }}>
            {node.type === 'field' ? (
                <ConfiguredFieldRenderer node={node} {...bindings} />
            ) : (
                <Typography variant="caption" color="text.secondary">
                    {node.text}
                </Typography>
            )}
        </Box>
    );
}

/** Recursive standard form renderer. Stable IDs preserve React identity during reordering. */
export function ConfiguredFormTree({
    nodes,
    ...bindings
}: { nodes: readonly ConfiguredComponent[] } & FormTreeBindings) {
    return (
        <ConfiguredOrder
            items={nodes.map((node) => ({
                id: node.id,
                optional: node.optional,
                node: <ConfiguredNodeRenderer node={node} {...bindings} />,
            }))}
        />
    );
}
