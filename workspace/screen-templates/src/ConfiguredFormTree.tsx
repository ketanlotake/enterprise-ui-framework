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

type TreeBindings = {
    units?: Readonly<Record<string, string | undefined>>;
    runAction?: (id: string) => void;
};

function Field({ node, units, runAction }: { node: ConfiguredField } & TreeBindings) {
    const { control } = useFormContext();
    const config = useComponentPresentation(node.id);
    const unit = units?.[node.id] ?? node.unit;
    const field = (
        <Controller
            name={node.name}
            control={control}
            render={({ field, fieldState }) => {
                const { ref, ...binding } = field;
                const options = node.options?.filter(
                    ([value]) =>
                        config?.options ||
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
                            ...(unit
                                ? {
                                      input: {
                                          endAdornment: (
                                              <InputAdornment position="end">
                                                  {unit}
                                              </InputAdornment>
                                          ),
                                      },
                                  }
                                : {}),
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
    if (!button) return field;
    const action = (
        <AppButton
            configId={button.id}
            configurableVisibility
            type="button"
            variant="outlined"
            disabled={button.disabled || !button.action || !runAction}
            onClick={() => {
                if (button.action) runAction?.(button.action);
            }}
        >
            {button.label}
        </AppButton>
    );
    return button.placement === 'below' ? (
        <Stack spacing={1.25} alignItems="flex-start">
            {field}
            {action}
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
            {field}
            {action}
        </Box>
    );
}

function RenderNode({ node, ...bindings }: { node: ConfiguredComponent } & TreeBindings) {
    const config = useComponentPresentation(node.id);
    if (node.type === 'group') {
        const columns = config?.columns === 2 ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)';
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
                <Field node={node} {...bindings} />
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
}: { nodes: readonly ConfiguredComponent[] } & TreeBindings) {
    return (
        <ConfiguredOrder
            items={nodes.map((node) => ({
                id: node.id,
                optional: node.optional,
                node: <RenderNode node={node} {...bindings} />,
            }))}
        />
    );
}
